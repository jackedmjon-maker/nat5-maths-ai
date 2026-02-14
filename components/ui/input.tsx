import React from "react";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className = "", ...rest } = props;
  return (
    <input
      className={`h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none
      focus:ring-2 focus:ring-blue-500/25 ${className}`}
      {...rest}
    />
  );
}