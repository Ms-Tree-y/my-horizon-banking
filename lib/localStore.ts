// ============================================================
// 本地数据存储 — 替代 Appwrite + Plaid + Dwolla
// 所有数据存在内存中，重启服务器会重置为初始演示数据
// 使用 globalThis 确保 Next.js server action 和 page 间数据共享
// ============================================================

// 类型声明
declare global {
  var __banking_users: StoredUser[] | undefined;
  var __banking_banks: StoredBank[] | undefined;
  var __banking_accountDataMap: Record<string, StoredAccountData> | undefined;
  var __banking_institutions: StoredInstitution[] | undefined;
  var __banking_transactions: StoredTransaction[] | undefined;
  var __banking_sessions: Map<string, string> | undefined;
}

// ---------- 类型定义 ----------
interface StoredUser {
  $id: string;
  email: string;
  userId: string;
  dwollaCustomerUrl: string;
  dwollaCustomerId: string;
  firstName: string;
  lastName: string;
  name: string;
  address1: string;
  city: string;
  state: string;
  postalCode: string;
  dateOfBirth: string;
  ssn: string;
  password: string;   // 本地存储用，实际项目绝不能这样存密码
}

interface StoredBank {
  $id: string;
  accountId: string;
  bankId: string;
  accessToken: string;
  fundingSourceUrl: string;
  userId: string;
  shareableId: string;
}

interface StoredAccountData {
  id: string;
  availableBalance: number;
  currentBalance: number;
  officialName: string;
  mask: string;
  institutionId: string;
  name: string;
  type: string;
  subtype: string;
}

interface StoredInstitution {
  institution_id: string;
  name: string;
  logo: string | null;
}

interface StoredTransaction {
  id: string;
  $id: string;
  name: string;
  paymentChannel: string;
  type: string;
  accountId: string;
  amount: number;
  pending: boolean;
  category: string;
  date: string;
  image: string;
  $createdAt: string;
  channel: string;
  senderBankId: string;
  receiverBankId: string;
}

// ---------- 内存数据（用 globalThis 保证跨模块共享） ----------
const users: StoredUser[] = globalThis.__banking_users || [];
const banks: StoredBank[] = globalThis.__banking_banks || [];
const accountDataMap: Record<string, StoredAccountData> =
  globalThis.__banking_accountDataMap || {};
const institutions: StoredInstitution[] =
  globalThis.__banking_institutions || [];
const transactions: StoredTransaction[] =
  globalThis.__banking_transactions || [];
const sessions: Map<string, string> =
  globalThis.__banking_sessions || new Map();

// 保存到 globalThis（确保后续模块加载使用同一份数据）
globalThis.__banking_users = users;
globalThis.__banking_banks = banks;
globalThis.__banking_accountDataMap = accountDataMap;
globalThis.__banking_institutions = institutions;
globalThis.__banking_transactions = transactions;
globalThis.__banking_sessions = sessions;

// ---------- 初始化演示数据 ----------
function seedData() {
  // 防止重复填充
  if (users.length > 0) return;
  // --- 银行机构 ---
  institutions.push(
    {
      institution_id: "ins_cmb",
      name: "China Merchants Bank",
      logo: null,
    },
    {
      institution_id: "ins_icbc",
      name: "Industrial and Commercial Bank of China",
      logo: null,
    }
  );

  // --- 演示用户 ---
  users.push({
    $id: "user_demo_001",
    email: "wangxm@example.com",
    userId: "user_demo_001",
    dwollaCustomerUrl: "https://api-sandbox.dwolla.com/customers/demo_001",
    dwollaCustomerId: "cust_demo_001",
    firstName: "Xiaoming",
    lastName: "Wang",
    name: "Xiaoming Wang",
    address1: "",
    city: "",
    state: "",
    postalCode: "",
    dateOfBirth: "",
    ssn: "",
    password: "12345678",
  });

  // --- 银行账户数据 ---
  accountDataMap["token_cmb_savings"] = {
    id: "cmb_account_001",
    availableBalance: 25680.50,
    currentBalance: 25680.50,
    officialName: "CMB Savings Account",
    mask: "8825",
    institutionId: "ins_cmb",
    name: "招商银行储蓄卡",
    type: "depository",
    subtype: "savings",
  };

  accountDataMap["token_icbc_checking"] = {
    id: "icbc_account_001",
    availableBalance: 8420.75,
    currentBalance: 8420.75,
    officialName: "ICBC Salary Account",
    mask: "3719",
    institutionId: "ins_icbc",
    name: "工商银行工资卡",
    type: "depository",
    subtype: "checking",
  };

  // --- 绑定的银行 ---
  banks.push(
    {
      $id: "bank_demo_001",
      accountId: "cmb_account_001",
      bankId: "item_cmb_001",
      accessToken: "token_cmb_savings",
      fundingSourceUrl:
        "https://api-sandbox.dwolla.com/funding-sources/demo_001",
      userId: "user_demo_001",
      shareableId: btoa("cmb_account_001"), // encryptId
    },
    {
      $id: "bank_demo_002",
      accountId: "icbc_account_001",
      bankId: "item_icbc_001",
      accessToken: "token_icbc_checking",
      fundingSourceUrl:
        "https://api-sandbox.dwolla.com/funding-sources/demo_002",
      userId: "user_demo_001",
      shareableId: btoa("icbc_account_001"), // encryptId
    }
  );

  // --- 交易记录（15条，模拟真实场景） ---
  const now = new Date();
  const day = 24 * 60 * 60 * 1000; // 一天的毫秒数

  const txData: Array<{
    name: string;
    accountId: string;
    amount: number;
    category: string;
    paymentChannel: string;
    daysAgo: number;
    senderBankId?: string;
    receiverBankId?: string;
    channel?: string;
  }> = [
    // 招商银行交易
    { name: "工资入账", accountId: "cmb_account_001", amount: 15000, category: "Transfer", paymentChannel: "online", daysAgo: 0, channel: "online", senderBankId: "bank_demo_002", receiverBankId: "bank_demo_001" },
    { name: "微信支付 - 美团外卖", accountId: "cmb_account_001", amount: -42.50, category: "Food and Drink", paymentChannel: "online", daysAgo: 1 },
    { name: "支付宝 - 淘宝购物", accountId: "cmb_account_001", amount: -299.00, category: "Shopping", paymentChannel: "online", daysAgo: 2 },
    { name: "房租转账", accountId: "cmb_account_001", amount: -3500, category: "Transfer", paymentChannel: "online", daysAgo: 3, channel: "online", senderBankId: "bank_demo_001", receiverBankId: "bank_demo_002" },
    { name: "滴滴出行", accountId: "cmb_account_001", amount: -35.80, category: "Travel", paymentChannel: "online", daysAgo: 4 },
    { name: "星巴克咖啡", accountId: "cmb_account_001", amount: -38.00, category: "Food and Drink", paymentChannel: "in_store", daysAgo: 5 },
    { name: "国家电网 - 电费", accountId: "cmb_account_001", amount: -156.30, category: "Payment", paymentChannel: "online", daysAgo: 6 },
    { name: "余额宝收益", accountId: "cmb_account_001", amount: 12.80, category: "Transfer", paymentChannel: "online", daysAgo: 7 },
    // 工商银行交易
    { name: "兼职收入", accountId: "icbc_account_001", amount: 3000, category: "Transfer", paymentChannel: "online", daysAgo: 2, channel: "online", senderBankId: "bank_demo_001", receiverBankId: "bank_demo_002" },
    { name: "微信支付 - 滴滴打车", accountId: "icbc_account_001", amount: -24.50, category: "Travel", paymentChannel: "online", daysAgo: 3 },
    { name: "全家便利店", accountId: "icbc_account_001", amount: -18.50, category: "Food and Drink", paymentChannel: "in_store", daysAgo: 4 },
    { name: "京东购物", accountId: "icbc_account_001", amount: -599.00, category: "Shopping", paymentChannel: "online", daysAgo: 5 },
    { name: "微信支付 - 餐饮", accountId: "icbc_account_001", amount: -128.00, category: "Food and Drink", paymentChannel: "online", daysAgo: 6 },
    { name: "中国移动 - 话费", accountId: "icbc_account_001", amount: -88.00, category: "Payment", paymentChannel: "online", daysAgo: 7 },
    { name: "银行利息", accountId: "icbc_account_001", amount: 3.25, category: "Transfer", paymentChannel: "online", daysAgo: 8 },
  ];

  txData.forEach((tx, index) => {
    const txDate = new Date(now.getTime() - tx.daysAgo * day);
    const txCreatedAt = new Date(
      now.getTime() - tx.daysAgo * day + 3600000
    );
    const txId = `txn_demo_${String(index + 1).padStart(3, "0")}`;

    transactions.push({
      id: txId,
      $id: txId,
      name: tx.name,
      paymentChannel: tx.paymentChannel,
      type: tx.paymentChannel,  // 原始代码中 type 和 paymentChannel 相同
      accountId: tx.accountId,
      amount: tx.amount,
      pending: tx.daysAgo <= 1, // 1天内的交易标记为pending
      category: tx.category,
      date: txDate.toISOString().split("T")[0],
      image: "",
      $createdAt: txCreatedAt.toISOString(),
      channel: tx.channel || tx.paymentChannel,
      senderBankId: tx.senderBankId || "",
      receiverBankId: tx.receiverBankId || "",
    });
  });
}

// 启动时填充数据
seedData();

// ---------- 工具函数 ----------
let idCounter = 100;

function generateId(prefix: string): string {
  idCounter++;
  const rand = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${rand}_${idCounter}`;
}

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

// ---------- 对外暴露的 API ----------

// ===== 用户认证 =====

export function getUserByEmail(email: string) {
  const user = users.find((u) => u.email === email);
  return user ? deepClone(user) : null;
}

export function getUserById(userId: string) {
  const user = users.find((u) => u.userId === userId);
  return user ? deepClone(user) : null;
}

export function createUser(userData: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}) {
  const newUserId = generateId("user");
  const newUser: StoredUser = {
    $id: newUserId,
    email: userData.email,
    userId: newUserId,
    dwollaCustomerUrl: `https://api-sandbox.dwolla.com/customers/${newUserId}`,
    dwollaCustomerId: `cust_${newUserId}`,
    firstName: userData.firstName,
    lastName: userData.lastName,
    name: `${userData.firstName} ${userData.lastName}`,
    address1: "",
    city: "",
    state: "",
    postalCode: "",
    dateOfBirth: "",
    ssn: "",
    password: userData.password,
  };
  users.push(newUser);
  return deepClone(newUser);
}

export function validatePassword(email: string, password: string): boolean {
  const user = users.find((u) => u.email === email);
  return !!user && user.password === password;
}

export function createSession(userId: string): string {
  const sessionId = generateId("session");
  sessions.set(sessionId, userId);
  return sessionId;
}

export function getSessionUserId(sessionId: string): string | null {
  return sessions.get(sessionId) || null;
}

export function deleteSession(sessionId: string): void {
  sessions.delete(sessionId);
}

// ===== 银行账户（替代 Appwrite） =====

export function getBanksByUserId(userId: string) {
  const userBanks = banks.filter((b) => b.userId === userId);
  return deepClone(userBanks);
}

export function getBankById(documentId: string) {
  const bank = banks.find((b) => b.$id === documentId);
  return bank ? deepClone(bank) : null;
}

export function getBankByAccountId(accountId: string) {
  const bank = banks.find((b) => b.accountId === accountId);
  return bank ? deepClone(bank) : null;
}

export function createBankAccountLocal(bankData: {
  userId: string;
  accountId: string;
  bankId: string;
  accessToken: string;
  fundingSourceUrl: string;
  shareableId: string;
}) {
  const newBank: StoredBank = {
    $id: generateId("bank"),
    accountId: bankData.accountId,
    bankId: bankData.bankId,
    accessToken: bankData.accessToken,
    fundingSourceUrl: bankData.fundingSourceUrl,
    userId: bankData.userId,
    shareableId: bankData.shareableId,
  };
  banks.push(newBank);
  return deepClone(newBank);
}

// ===== 账户数据（替代 Plaid accountsGet） =====

export function getAccountByAccessToken(accessToken: string) {
  const data = accountDataMap[accessToken];
  if (!data) return null;

  // 查找关联的 bank 以获取 appwriteItemId 和 shareableId
  const bank = banks.find((b) => b.accessToken === accessToken);

  // 从交易记录计算 availableBalance
  const accountTxns = transactions.filter(
    (t) => t.accountId === data?.id
  );
  const pendingAmount = accountTxns
    .filter((t) => t.pending)
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    id: data.id,
    availableBalance: data.currentBalance - pendingAmount,
    currentBalance: data.currentBalance,
    officialName: data.officialName,
    mask: data.mask,
    institutionId: data.institutionId,
    name: data.name,
    type: data.type,
    subtype: data.subtype,
    appwriteItemId: bank?.$id || "",
    shareableId: bank?.shareableId || "",
  };
}

export function addAccountData(
  accessToken: string,
  data: StoredAccountData
) {
  accountDataMap[accessToken] = data;
}

// ===== 机构信息（替代 Plaid institutionsGetById） =====

export function getInstitution(institutionId: string) {
  const inst = institutions.find((i) => i.institution_id === institutionId);
  if (!inst) return null;
  return deepClone(inst);
}

// ===== 交易记录（替代 Appwrite transactions 集合） =====

export function getTransactionsByAccessToken(accessToken: string) {
  // 通过 accessToken 找到对应的 account
  const data = accountDataMap[accessToken];
  if (!data) return [];

  const accountTxns = transactions.filter(
    (t) => t.accountId === data.id
  );
  // 按日期降序排列
  const sorted = [...accountTxns].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  return deepClone(sorted);
}

export function getTransactionsByBankId(bankId: string) {
  const senderTxns = transactions.filter(
    (t) => t.senderBankId === bankId
  );
  const receiverTxns = transactions.filter(
    (t) => t.receiverBankId === bankId
  );

  return {
    total: senderTxns.length + receiverTxns.length,
    documents: deepClone([...senderTxns, ...receiverTxns]),
  };
}

export function createTransactionLocal(txnData: {
  name: string;
  amount: string;
  senderId: string;
  senderBankId: string;
  receiverId: string;
  receiverBankId: string;
  email: string;
}) {
  const newTx: StoredTransaction = {
    id: generateId("txn"),
    $id: generateId("txn"),
    name: txnData.name,
    paymentChannel: "online",
    type: "online",
    accountId: "", // 转账类交易不绑定单个账户
    amount: parseFloat(txnData.amount),
    pending: true,
    category: "Transfer",
    date: new Date().toISOString().split("T")[0],
    image: "",
    $createdAt: new Date().toISOString(),
    channel: "online",
    senderBankId: txnData.senderBankId,
    receiverBankId: txnData.receiverBankId,
  };
  transactions.push(newTx);
  return deepClone(newTx);
}

// ===== 转账（替代 Dwolla） =====

export function executeTransfer(
  sourceFundingSourceUrl: string,
  destinationFundingSourceUrl: string,
  amount: string
): string | null {
  const amountNum = parseFloat(amount);
  if (isNaN(amountNum) || amountNum <= 0) return null;

  // 找到源银行和目标银行
  const sourceBank = banks.find(
    (b) => b.fundingSourceUrl === sourceFundingSourceUrl
  );
  const destBank = banks.find(
    (b) => b.fundingSourceUrl === destinationFundingSourceUrl
  );

  if (!sourceBank || !destBank) return null;

  // 找到对应的账户数据
  const sourceAccount = accountDataMap[sourceBank.accessToken];
  const destAccount = accountDataMap[destBank.accessToken];

  if (!sourceAccount || !destAccount) return null;

  // 检查余额是否充足
  if (sourceAccount.currentBalance < amountNum) return null;

  // 更新余额
  sourceAccount.currentBalance -= amountNum;
  sourceAccount.availableBalance = sourceAccount.currentBalance;

  destAccount.currentBalance += amountNum;
  destAccount.availableBalance = destAccount.currentBalance;

  return `https://api-sandbox.dwolla.com/transfers/${generateId("transfer")}`;
}
