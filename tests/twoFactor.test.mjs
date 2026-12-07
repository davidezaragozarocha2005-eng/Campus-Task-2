import test from "node:test";
import assert from "node:assert/strict";
import { twoFactorService, MAX_2FA_ATTEMPTS, OTP_TTL_MS } from "../src/domain/services/twoFactorService.js";

test("2FA rechaza verificación cuando no hay desafío activo", () => {
  twoFactorService.clear();
  assert.throws(() => twoFactorService.verifyCode("123456"), /No hay un código 2FA activo/);
});

test("2FA rechaza códigos que no tienen exactamente 6 dígitos numéricos", () => {
  twoFactorService.clear();
  assert.throws(() => twoFactorService.verifyCode("123"), /6 dígitos/);
  assert.throws(() => twoFactorService.verifyCode("1234567"), /6 dígitos/);
  assert.throws(() => twoFactorService.verifyCode("12ab56"), /6 dígitos/);
});

test("2FA genera código de 6 dígitos, rechaza incorrecto, valida correcto e impide reutilización", async () => {
  twoFactorService.clear();
  let sentCode = null;
  globalThis.fetch = async (_url, opts) => {
    sentCode = JSON.parse(opts.body).template_params.code;
    return { ok: true, text: async () => "OK" };
  };

  const sent = await twoFactorService.sendChallengeEmail({
    email: "estudiante@my.uvm.edu.mx",
    fullName: "Estudiante Prueba",
  });
  assert.equal(sent.sent, true);
  assert.match(sentCode, /^\d{6}$/);

  const wrongCode = sentCode === "000000" ? "111111" : "000000";
  assert.throws(() => twoFactorService.verifyCode(wrongCode), /incorrecto/i);
  assert.equal(twoFactorService.getRemainingAttempts(), MAX_2FA_ATTEMPTS - 1);

  const ok = twoFactorService.verifyCode(sentCode);
  assert.equal(ok.verified, true);
  assert.match(ok.token, /^2fa_/);

  // Reutilización del mismo código debe fallar
  assert.throws(() => twoFactorService.verifyCode(sentCode), /No hay un código 2FA activo/);
});

test("2FA rechaza código expirado después de 5 minutos", async () => {
  twoFactorService.clear();
  let sentCode = null;
  globalThis.fetch = async (_url, opts) => {
    sentCode = JSON.parse(opts.body).template_params.code;
    return { ok: true, text: async () => "OK" };
  };

  const realNow = Date.now;
  const start = 1700000000000;
  Date.now = () => start;
  try {
    await twoFactorService.sendChallengeEmail({
      email: "estudiante@my.uvm.edu.mx",
      fullName: "Estudiante Prueba",
    });
    Date.now = () => start + OTP_TTL_MS + 1;
    assert.throws(() => twoFactorService.verifyCode(sentCode), /expiró/i);
  } finally {
    Date.now = realNow;
  }
});

test("2FA invalida el desafío después de 5 intentos fallidos consecutivos", async () => {
  twoFactorService.clear();
  let sentCode = null;
  globalThis.fetch = async (_url, opts) => {
    sentCode = JSON.parse(opts.body).template_params.code;
    return { ok: true, text: async () => "OK" };
  };

  await twoFactorService.sendChallengeEmail({
    email: "estudiante@my.uvm.edu.mx",
    fullName: "Estudiante Prueba",
  });

  const wrongCode = sentCode === "999999" ? "888888" : "999999";
  for (let i = 1; i < MAX_2FA_ATTEMPTS; i++) {
    assert.throws(() => twoFactorService.verifyCode(wrongCode), /Te quedan/);
  }
  assert.throws(() => twoFactorService.verifyCode(wrongCode), /Demasiados intentos fallidos/);
  assert.equal(twoFactorService.getRemainingAttempts(), 0);

  // Incluso el código correcto queda invalidado tras agotar intentos
  assert.throws(() => twoFactorService.verifyCode(sentCode), /No hay un código 2FA activo/);
});
