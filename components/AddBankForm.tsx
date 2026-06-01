"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Label } from "./ui/label";
import { Loader2 } from "lucide-react";
import { addBankComplete } from "@/lib/actions/user.actions";

const AddBankForm = ({ user, variant }: AddBankFormProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [bankName, setBankName] = useState("");
  const [accountType, setAccountType] = useState("depository");
  const [initialBalance, setInitialBalance] = useState("");

  const handleSubmit = async () => {
    if (!bankName.trim()) return;
    const balance = parseFloat(initialBalance) || 0;

    setIsLoading(true);
    try {
      // 通过服务端操作完成：创建账户数据 + 银行记录
      const result = await addBankComplete({
        bankName: bankName.trim(),
        accountType,
        initialBalance: balance,
        userId: user.$id,
      });

      if (result) {
        setOpen(false);
        router.refresh();
      }
    } catch (error) {
      console.error("添加银行失败:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const buttonContent = (
    <>
      {variant === "primary" ? (
        <Button
          type="button"
          className="plaidlink-primary"
        >
          添加银行
        </Button>
      ) : variant === "ghost" ? (
        <Button type="button" variant="ghost" className="plaidlink-ghost">
          <Image
            src="/icons/connect-bank.svg"
            alt="connect bank"
            width={24}
            height={24}
          />
          <p className="hiddenl text-[16px] font-semibold text-black-2 xl:block">
            添加银行
          </p>
        </Button>
      ) : (
        <Button type="button" className="plaidlink-default">
          <Image
            src="/icons/connect-bank.svg"
            alt="connect bank"
            width={24}
            height={24}
          />
          <p className="text-[16px] font-semibold text-black-2">添加银行</p>
        </Button>
      )}
    </>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{buttonContent}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>添加银行账户</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="bankName">银行名称</Label>
            <Input
              id="bankName"
              placeholder="例如：招商银行储蓄卡"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="accountType">账户类型</Label>
            <Select value={accountType} onValueChange={setAccountType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="depository">储蓄账户</SelectItem>
                <SelectItem value="credit">信用卡</SelectItem>
                <SelectItem value="investment">投资账户</SelectItem>
                <SelectItem value="other">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="balance">初始余额 (¥)</Label>
            <Input
              id="balance"
              type="number"
              placeholder="0.00"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
            />
          </div>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !bankName.trim()}
            className="w-full"
          >
            {isLoading ? (
              <>
                <Loader2 size={20} className="animate-spin" /> &nbsp; 添加中...
              </>
            ) : (
              "确认添加"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddBankForm;
