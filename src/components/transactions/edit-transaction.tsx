"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface EditTransactionProps {
  isOpen: boolean;
  transaction: {
    id: string;
    date: string;
    description: string;
    amount: string;
  } | null;
  onSave: (id: string, data: { description: string; amount: number; date: string }) => void;
  onCancel: () => void;
}

export function EditTransaction({ isOpen, transaction, onSave, onCancel }: EditTransactionProps) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");

  if (!isOpen || !transaction) return null;

  if (description === "" && transaction) {
    setDescription(transaction.description);
    setAmount(String(transaction.amount));
    setDate(new Date(transaction.date).toISOString().split("T")[0]);
  }

  function handleSave() {
    if (!transaction || !description || !amount || !date) return;
    onSave(transaction.id, {
      description,
      amount: parseFloat(amount),
      date,
    });
  }

  function handleCancel() {
    setDescription("");
    setAmount("");
    setDate("");
    onCancel();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/40" onClick={handleCancel} />
      <div className="relative z-10 w-full max-w-md rounded bg-white dark:bg-dark-surface p-6 shadow-xl">
        <h3 className="text-lg font-bold text-gray-900 dark:text-dark-text">Edit Transaction</h3>
        <div className="mt-4 space-y-4">
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Input
            label="Amount"
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <Input
            label="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={handleCancel}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave}>
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}
