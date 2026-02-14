import React from "react";

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className = "", ...rest } = props;
  return (
    <textarea
      className={`w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none
      focus:ring-2 focus:ring-blue-500/25 ${className}`}
      {...rest}
    />
  );
}