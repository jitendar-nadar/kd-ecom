"use client";

import Link from "next/link";
import { useBag } from "@/components/BagProvider";

export function BagLink() {
  const { count, ready } = useBag();

  return (
    <Link className="header-bag" href="/bag">
      Bag
      {ready && count > 0 ? <span>{count}</span> : null}
    </Link>
  );
}
