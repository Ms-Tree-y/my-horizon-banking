"use server";

import { createTransactionLocal, getTransactionsByBankId, executeTransfer } from "../localStore";
import { parseStringify } from "../utils";

// ===== 创建交易记录 =====
export const createTransaction = async (
  transaction: CreateTransactionProps
) => {
  try {
    const newTransaction = createTransactionLocal(transaction);
    return parseStringify(newTransaction);
  } catch (error) {
    console.log("Error creating transaction:", error);
    return null;
  }
};

// ===== 按银行 ID 获取交易记录 =====
export const getTransactionsByBankIdAction = async ({
  bankId,
}: getTransactionsByBankIdProps) => {
  try {
    const result = getTransactionsByBankId(bankId);
    return parseStringify(result);
  } catch (error) {
    console.log("Error getting transactions by bank ID:", error);
    return null;
  }
};

// ===== 执行转账（服务端操作） =====
export const executeTransferAction = async (params: {
  sourceFundingSourceUrl: string;
  destinationFundingSourceUrl: string;
  amount: string;
}) => {
  try {
    const result = executeTransfer(
      params.sourceFundingSourceUrl,
      params.destinationFundingSourceUrl,
      params.amount
    );
    return result;
  } catch (error) {
    console.log("Error executing transfer:", error);
    return null;
  }
};
