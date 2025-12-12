import { create } from 'zustand'
import { type Hash } from 'viem'
import { TX_STATUS, type TxStatus, type TxType } from '../lib/constants'

export interface PendingTransaction {
  hash: Hash
  type: TxType
  status: TxStatus
  description: string
  timestamp: number
  confirmations?: number
  error?: string
}

interface TransactionsState {
  pending: Map<Hash, PendingTransaction>
  
  // Actions
  addTransaction: (tx: Omit<PendingTransaction, 'timestamp'>) => void
  updateTransaction: (hash: Hash, updates: Partial<PendingTransaction>) => void
  removeTransaction: (hash: Hash) => void
  clearCompleted: () => void
  
  // Getters
  getPendingCount: () => number
  hasPending: () => boolean
}

export const useTransactionsStore = create<TransactionsState>((set, get) => ({
  pending: new Map(),
  
  addTransaction: (tx) =>
    set((state) => {
      const newPending = new Map(state.pending)
      newPending.set(tx.hash, {
        ...tx,
        timestamp: Date.now(),
      })
      return { pending: newPending }
    }),
  
  updateTransaction: (hash, updates) =>
    set((state) => {
      const newPending = new Map(state.pending)
      const existing = newPending.get(hash)
      if (existing) {
        newPending.set(hash, { ...existing, ...updates })
      }
      return { pending: newPending }
    }),
  
  removeTransaction: (hash) =>
    set((state) => {
      const newPending = new Map(state.pending)
      newPending.delete(hash)
      return { pending: newPending }
    }),
  
  clearCompleted: () =>
    set((state) => {
      const newPending = new Map(state.pending)
      for (const [hash, tx] of newPending) {
        if (tx.status === TX_STATUS.SUCCESS || tx.status === TX_STATUS.FAILED) {
          newPending.delete(hash)
        }
      }
      return { pending: newPending }
    }),
  
  getPendingCount: () => {
    const { pending } = get()
    let count = 0
    for (const tx of pending.values()) {
      if (
        tx.status === TX_STATUS.PENDING_SIGNATURE ||
        tx.status === TX_STATUS.PENDING_CONFIRMATION
      ) {
        count++
      }
    }
    return count
  },
  
  hasPending: () => get().getPendingCount() > 0,
}))
