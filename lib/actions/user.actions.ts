"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  getUserByEmail,
  getUserById,
  createUser,
  validatePassword,
  createSession,
  getSessionUserId,
  deleteSession,
  getBanksByUserId,
  getBankById,
  getBankByAccountId as getBankByAccountIdFromStore,
  createBankAccountLocal,
  addAccountData,
} from "../localStore";
import { parseStringify, encryptId } from "../utils";

// ===== 用户注册 =====
export const signUp = async ({ password, ...userData }: SignUpParams) => {
  try {
    // 检查邮箱是否已注册
    const existingUser = getUserByEmail(userData.email);
    if (existingUser) {
      console.error("Email already registered");
      return null;
    }

    // 在本地存储中创建用户
    const newUser = createUser({
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      password,
    });

    // 创建登录会话
    const sessionId = createSession(newUser.userId);

    cookies().set("appwrite-session", sessionId, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: false,
    });

    redirect("/");
  } catch (error) {
    console.error("Error during sign up:", error);
    return null;
  }
};

// ===== 用户登录 =====
export const signIn = async ({ email, password }: signInProps) => {
  try {
    console.log("=== signIn called ===", email, password);

    const isValid = validatePassword(email, password);
    console.log("validatePassword result:", isValid);

    if (!isValid) {
      console.error("Invalid email or password");
      return null;
    }

    const user = getUserByEmail(email);
    console.log("getUserByEmail result:", user ? "found" : "NOT FOUND");

    if (!user) return null;

    const sessionId = createSession(user.userId);
    console.log("sessionId:", sessionId);

    cookies().set("appwrite-session", sessionId, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: false,
    });

    console.log("cookie set, redirecting...");
    redirect("/");
  } catch (error) {
    console.error("Error during sign in:", error);
    return null;
  }
};

// ===== 获取当前登录用户 =====
export const getLoggedInUser = async () => {
  try {
    const cookieStore = cookies();
    const sessionCookie = cookieStore.get("appwrite-session");

    if (!sessionCookie?.value) return null;

    const userId = getSessionUserId(sessionCookie.value);
    if (!userId) return null;

    const user = getUserById(userId);
    return user ? parseStringify(user) : null;
  } catch (error) {
    console.log("Error getting logged in user:", error);
    return null;
  }
};

// ===== 退出登录 =====
export const logoutAccount = async () => {
  try {
    const cookieStore = cookies();
    const sessionCookie = cookieStore.get("appwrite-session");

    if (sessionCookie?.value) {
      deleteSession(sessionCookie.value);
    }

    cookies().delete("appwrite-session");
  } catch (error) {
    return null;
  }
};

// ===== 获取用户信息 =====
export const getUserInfo = async ({ userId }: getUserInfoProps) => {
  try {
    const user = getUserById(userId);
    return user ? parseStringify(user) : null;
  } catch (error) {
    console.log("Error getting user info:", error);
    return null;
  }
};

// ===== 创建连接银行的 Link Token（简化版——不再调用 Plaid） =====
export const createLinkToken = async (user: User) => {
  // 本地模式下不需要真实的 Plaid link token
  // AddBankForm 会直接弹出表单，不需要这个
  return parseStringify({ linkToken: "local_demo_token" });
};

// ===== 换公开令牌（简化版——不再调用 Plaid） =====
export const exchangePublicToken = async ({
  publicToken,
  user,
}: exchangePublicTokenProps) => {
  // 本地模式下由 AddBankForm 直接调用 createBankAccount
  // 保留此函数以满足可能的旧引用
  return parseStringify({ publicTokenExchange: "complete" });
};

// ===== 创建银行账户记录 =====
export const createBankAccount = async ({
  accessToken,
  userId,
  accountId,
  bankId,
  fundingSourceUrl,
  shareableId,
}: createBankAccountProps) => {
  try {
    const bankAccount = createBankAccountLocal({
      userId,
      bankId,
      accountId,
      accessToken,
      fundingSourceUrl,
      shareableId,
    });

    revalidatePath("/");
    return parseStringify(bankAccount);
  } catch (error) {
    console.log("Error creating bank account:", error);
    return null;
  }
};

// ===== 获取用户的所有银行 =====
export const getBanks = async ({ userId }: getBanksProps) => {
  try {
    const bankList = getBanksByUserId(userId);
    return parseStringify(bankList);
  } catch (error) {
    console.log("Error getting banks:", error);
    return null;
  }
};

// ===== 获取单个银行（按文档 ID） =====
export const getBank = async ({ documentId }: getBankProps) => {
  try {
    const bank = getBankById(documentId);
    return bank ? parseStringify(bank) : null;
  } catch (error) {
    console.log("Error getting bank:", error);
    return null;
  }
};

// ===== 获取单个银行（按账户 ID） =====
export const getBankByAccountId = async ({
  accountId,
}: getBankByAccountIdProps) => {
  try {
    const bank = getBankByAccountIdFromStore(accountId);
    if (!bank) return null;
    return parseStringify(bank);
  } catch (error) {
    console.log("Error getting bank by account ID:", error);
    return null;
  }
};

// ===== 添加银行（完整流程：创建账户数据 + 银行记录） =====
export const addBankComplete = async (params: {
  bankName: string;
  accountType: string;
  initialBalance: number;
  userId: string;
}) => {
  try {
    const accountId = `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const bankId = `item_local_${Date.now()}`;
    const accessToken = `token_${accountId}`;
    const fundingSourceUrl = `https://api-sandbox.local/funding-sources/${accountId}`;

    // 在服务端添加账户数据
    addAccountData(accessToken, {
      id: accountId,
      availableBalance: params.initialBalance,
      currentBalance: params.initialBalance,
      officialName: params.bankName,
      mask: accountId.slice(-4),
      institutionId: "ins_local",
      name: params.bankName,
      type: params.accountType,
      subtype: params.accountType === "depository" ? "savings" : "checking",
    });

    // 创建银行记录
    const bankAccount = createBankAccountLocal({
      userId: params.userId,
      bankId,
      accountId,
      accessToken,
      fundingSourceUrl,
      shareableId: btoa(accountId),
    });

    revalidatePath("/");
    return parseStringify(bankAccount);
  } catch (error) {
    console.log("Error adding bank:", error);
    return null;
  }
};
