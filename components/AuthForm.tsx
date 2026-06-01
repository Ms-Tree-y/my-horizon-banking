"use client";

import Image from "next/image";
import Link from "next/link";
import React, { useState } from "react";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Form,
} from "@/components/ui/form";
import CustomInput from "./CustomInput";
import { authFormSchema } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { signIn, signUp } from "@/lib/actions/user.actions";

const AuthForm = ({ type }: { type: string }) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const formSchema = authFormSchema(type);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    setIsLoading(true);

    try {
      if (type === "sign-up") {
        const userData = {
          firstName: data.firstName!,
          lastName: data.lastName!,
          email: data.email,
          password: data.password,
        };

        await signUp(userData);
        // 如果到这里说明注册失败
        setErrorMsg("注册失败，该邮箱可能已被注册");
      }

      if (type === "sign-in") {
        await signIn({
          email: data.email,
          password: data.password,
        });
        // 如果到这里说明登录失败
        setErrorMsg("邮箱或密码错误，请重试");
      }
    } catch (error) {
      console.log(error);
      setErrorMsg("发生错误，请重试");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="auth-form">
      <header className="flex flex-col gap-5 md:gap-8">
        <Link href="/" className="cursor-pointer flex items-center gap-1">
          <Image
            src="/icons/logo.svg"
            width={34}
            height={34}
            alt="Horizon logo"
          />
          <h1 className="text-26 font-ibm-plex-serif font-bold text-black-1">
            Horizon
          </h1>
        </Link>

        <div className="flex flex-col gap-1 md:gap-3">
          <h1 className="text-24 lg:text-36 font-semibold text-gray-900">
            {type === "sign-in" ? "登录" : "注册"}
            <p className="text-16 font-normal text-gray-600">
              请输入您的信息
            </p>
          </h1>
        </div>
      </header>

      {errorMsg && (
        <div className="rounded-md bg-red-50 p-4 text-center text-sm text-red-600">
          {errorMsg}
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {type === "sign-up" && (
            <div className="flex gap-4">
              <CustomInput
                control={form.control}
                name="firstName"
                label="姓"
                placeholder="请输入姓"
              />
              <CustomInput
                control={form.control}
                name="lastName"
                label="名"
                placeholder="请输入名"
              />
            </div>
          )}

          <CustomInput
            control={form.control}
            name="email"
            label="邮箱"
            placeholder="请输入邮箱"
          />

          <CustomInput
            control={form.control}
            name="password"
            label="密码"
            placeholder="请输入密码"
          />

          <div className="flex flex-col gap-4">
            <Button type="submit" disabled={isLoading} className="form-btn">
              {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin" /> &nbsp;
                  加载中...
                </>
              ) : type === "sign-in" ? (
                "登录"
              ) : (
                "注册"
              )}
            </Button>
          </div>
        </form>
      </Form>

      <footer className="flex justify-center gap-1">
        <p className="text-14 font-normal text-gray-600">
          {type === "sign-in" ? "还没有账号？" : "已有账号？"}
        </p>
        <Link
          href={type === "sign-in" ? "/sign-up" : "/sign-in"}
          className="form-link"
        >
          {type === "sign-in" ? "注册" : "登录"}
        </Link>
      </footer>
    </section>
  );
};

export default AuthForm;
