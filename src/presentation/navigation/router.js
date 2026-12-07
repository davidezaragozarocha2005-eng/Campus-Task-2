import { LoginScreen } from "../screens/LoginScreen.js";
import { FeedScreen } from "../screens/FeedScreen.js";
import { CreateTaskScreen } from "../screens/CreateTaskScreen.js";
import { DetailChatScreen } from "../screens/DetailChatScreen.js";
import { MessagesScreen } from "../screens/MessagesScreen.js";
import { ProfileWalletScreen } from "../screens/ProfileWalletScreen.js";

export const routes = {
  login: LoginScreen,
  feed: FeedScreen,
  create: CreateTaskScreen,
  detail: DetailChatScreen,
  messages: MessagesScreen,
  profile: ProfileWalletScreen,
};
