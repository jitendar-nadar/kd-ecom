"use client";

import { deleteProductAction } from "@/lib/actions";

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  return (
    <form
      action={deleteProductAction}
      onSubmit={(event) => {
        if (!window.confirm(`Remove ${name} from the shop?`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="admin-action danger" type="submit">
        Delete
      </button>
    </form>
  );
}
