"use server";

import {
  getBanksByUserId,
  getBankById,
  getAccountByAccessToken,
  getInstitution,
  getTransactionsByAccessToken,
  getTransactionsByBankId,
} from "../localStore";
import { parseStringify } from "../utils";

// ===== 获取多个银行账户（首页用） =====
export const getAccounts = async ({ userId }: getAccountsProps) => {
  try {
    const bankList = getBanksByUserId(userId);

    const accounts = await Promise.all(
      bankList.map(async (bank: Bank) => {
        // 从本地存储获取账户信息
        const accountData = getAccountByAccessToken(bank.accessToken);

        if (!accountData) return null;

        // 获取银行机构信息
        const institution = getInstitution(accountData.institutionId);

        const account = {
          id: accountData.id,
          availableBalance: accountData.availableBalance,
          currentBalance: accountData.currentBalance,
          institutionId: institution ? institution.institution_id : accountData.institutionId,
          name: accountData.name,
          officialName: accountData.officialName,
          mask: accountData.mask,
          type: accountData.type as string,
          subtype: accountData.subtype as string,
          appwriteItemId: accountData.appwriteItemId,
          shareableId: accountData.shareableId,
        };

        return account;
      })
    );

    const validAccounts = accounts.filter(Boolean);
    const totalBanks = validAccounts.length;
    const totalCurrentBalance = validAccounts.reduce((total, account) => {
      return total + (account?.currentBalance || 0);
    }, 0);

    return parseStringify({
      data: validAccounts,
      totalBanks,
      totalCurrentBalance,
    });
  } catch (error) {
    console.error("An error occurred while getting the accounts:", error);
  }
};

// ===== 获取单个银行账户详情（交易历史页用） =====
export const getAccount = async ({ appwriteItemId }: getAccountProps) => {
  try {
    // 从本地存储获取银行记录
    const bank = getBankById(appwriteItemId);

    if (!bank) return null;

    // 获取账户信息
    const accountData = getAccountByAccessToken(bank.accessToken);

    if (!accountData) return null;

    // 获取转账交易（从 App 内转账的记录）
    const transferTransactionsData = getTransactionsByBankId(bank.$id);

    const transferTransactions = transferTransactionsData.documents.map(
      (transferData: Transaction) => ({
        id: transferData.$id,
        name: transferData.name!,
        amount: transferData.amount!,
        date: transferData.$createdAt,
        paymentChannel: transferData.channel,
        category: transferData.category,
        type: transferData.senderBankId === bank.$id ? "debit" : "credit",
      })
    );

    // 获取银行机构信息
    const institution = getInstitution(accountData.institutionId);

    // 获取银行流水
    const allBankTransactions = getTransactionsByAccessToken(bank.accessToken);

    const account = {
      id: accountData.id,
      availableBalance: accountData.availableBalance,
      currentBalance: accountData.currentBalance,
      institutionId: institution ? institution.institution_id : accountData.institutionId,
      name: accountData.name,
      officialName: accountData.officialName,
      mask: accountData.mask,
      type: accountData.type as string,
      subtype: accountData.subtype as string,
      appwriteItemId: bank.$id,
    };

    // 合并交易并按日期排序（最新在前）
    const allTransactions = [
      ...allBankTransactions,
      ...transferTransactions,
    ].sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    return parseStringify({
      data: account,
      transactions: allTransactions,
    });
  } catch (error) {
    console.error("An error occurred while getting the account:", error);
  }
};

// ===== 获取银行机构信息（保留，但内部调用本地存储） =====
export const getInstitutionById = async ({
  institutionId,
}: getInstitutionProps) => {
  try {
    const inst = getInstitution(institutionId);
    return inst ? parseStringify(inst) : null;
  } catch (error) {
    console.error("An error occurred while getting the institution:", error);
  }
};

// ===== 获取交易流水 =====
export const getTransactions = async ({
  accessToken,
}: getTransactionsProps) => {
  try {
    const txns = getTransactionsByAccessToken(accessToken);
    return parseStringify(txns);
  } catch (error) {
    console.error("An error occurred while getting transactions:", error);
  }
};

// ===== 创建转账（本地版本，替代 Plaid transfer API） =====
export const createTransfer = async () => {
  // 本地版不需要调用 Plaid transfer API
  // 实际转账由 PaymentTransferForm 调用 executeTransfer 完成
  return null;
};
