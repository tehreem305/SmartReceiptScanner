import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { deleteBudget, fetchBudgets, saveBudget } from '@/services/budgetService';
import { fetchCategories } from '@/services/categoryService';
import {
  createReceipt,
  deleteReceipt,
  fetchReceipts,
  removeReceiptImage,
  updateReceipt,
  uploadReceiptImage,
} from '@/services/receiptService';
import { Budget, Category, CurrencyCode, Receipt, ReceiptDraft } from '@/types/receipt';
import { useAuth } from './AuthContext';

interface ExpenseContextValue {
  receipts: Receipt[];
  categories: Category[];
  budgets: Budget[];
  loading: boolean;
  refreshing: boolean;
  submitting: boolean;
  error: string | null;
  refreshAll: (options?: { silent?: boolean }) => Promise<void>;
  addReceipt: (draft: ReceiptDraft, clientRequestId?: string) => Promise<Receipt>;
  editReceipt: (receiptId: string, draft: ReceiptDraft) => Promise<Receipt>;
  removeReceipt: (receipt: Receipt) => Promise<void>;
  upsertBudget: (params: {
    id?: string;
    categoryId: string | null;
    month: string;
    amount: number;
    currency: CurrencyCode;
    alertThresholdPercent: number;
  }) => Promise<Budget>;
  removeBudget: (budgetId: string) => Promise<void>;
}

const ExpenseContext = createContext<ExpenseContextValue | null>(null);

export function ExpenseProvider({ children }: { children: React.ReactNode }) {
  const { isConfigured, user, loading: authLoading } = useAuth();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const submitLockRef = useRef<boolean>(false);

  const refreshAll = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!isConfigured || !user) {
        setReceipts([]);
        setCategories([]);
        setBudgets([]);
        setError(null);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (options?.silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const [nextReceipts, nextCategories, nextBudgets] = await Promise.all([
          fetchReceipts(),
          fetchCategories(),
          fetchBudgets(),
        ]);
        setReceipts(nextReceipts);
        setCategories(nextCategories);
        setBudgets(nextBudgets);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load your expenses.';
        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isConfigured, user]
  );

  useEffect(() => {
    if (authLoading) return;
    const timer = setTimeout(() => {
      void refreshAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [authLoading, refreshAll]);

  const addReceipt = useCallback(
    async (draft: ReceiptDraft, clientRequestId?: string): Promise<Receipt> => {
      if (!user) throw new Error('Please sign in to save receipts.');
      if (submitLockRef.current) {
        throw new Error('A save is already in progress. Please wait.');
      }

      submitLockRef.current = true;
      setSubmitting(true);
      let uploadedNewImagePath: string | null = null;
      try {
        let imagePath = draft.image_path ?? null;
        if (!imagePath && draft.image_uri) {
          imagePath = await uploadReceiptImage(user.id, draft.image_uri);
          uploadedNewImagePath = imagePath;
        }

        const saved = await createReceipt({
          userId: user.id,
          draft: { ...draft, image_path: imagePath },
          clientRequestId,
        });

        setReceipts((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
        return saved;
      } catch (err) {
        if (uploadedNewImagePath) {
          await removeReceiptImage(uploadedNewImagePath);
        }
        throw err;
      } finally {
        submitLockRef.current = false;
        setSubmitting(false);
      }
    },
    [user]
  );

  const editReceipt = useCallback(
    async (receiptId: string, draft: ReceiptDraft): Promise<Receipt> => {
      if (!user) throw new Error('Please sign in to edit receipts.');
      if (submitLockRef.current) {
        throw new Error('An update is already in progress. Please wait.');
      }

      submitLockRef.current = true;
      setSubmitting(true);
      try {
        const updated = await updateReceipt({ receiptId, draft });
        setReceipts((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        return updated;
      } finally {
        submitLockRef.current = false;
        setSubmitting(false);
      }
    },
    [user]
  );

  const removeReceipt = useCallback(
    async (receipt: Receipt): Promise<void> => {
      if (!user) throw new Error('Please sign in to delete receipts.');
      await deleteReceipt({ id: receipt.id, image_path: receipt.image_path });
      setReceipts((prev) => prev.filter((r) => r.id !== receipt.id));
    },
    [user]
  );

  const upsertBudget = useCallback(
    async (params: {
      id?: string;
      categoryId: string | null;
      month: string;
      amount: number;
      currency: CurrencyCode;
      alertThresholdPercent: number;
    }): Promise<Budget> => {
      if (!user) throw new Error('Please sign in to manage budgets.');
      const saved = await saveBudget({ ...params, userId: user.id });
      setBudgets((prev) => {
        const filtered = prev.filter((b) => b.id !== saved.id);
        return [saved, ...filtered];
      });
      return saved;
    },
    [user]
  );

  const removeBudget = useCallback(
    async (budgetId: string): Promise<void> => {
      if (!user) throw new Error('Please sign in to delete budgets.');
      await deleteBudget(budgetId);
      setBudgets((prev) => prev.filter((b) => b.id !== budgetId));
    },
    [user]
  );

  const value = useMemo<ExpenseContextValue>(
    () => ({
      receipts,
      categories,
      budgets,
      loading,
      refreshing,
      submitting,
      error,
      refreshAll,
      addReceipt,
      editReceipt,
      removeReceipt,
      upsertBudget,
      removeBudget,
    }),
    [
      receipts,
      categories,
      budgets,
      loading,
      refreshing,
      submitting,
      error,
      refreshAll,
      addReceipt,
      editReceipt,
      removeReceipt,
      upsertBudget,
      removeBudget,
    ]
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

export function useExpenses(): ExpenseContextValue {
  const ctx = useContext(ExpenseContext);
  if (!ctx) throw new Error('useExpenses must be used inside ExpenseProvider');
  return ctx;
}
