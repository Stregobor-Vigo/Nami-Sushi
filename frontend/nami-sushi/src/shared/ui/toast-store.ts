import { create } from 'zustand'

export const useNotice = create<{ message: string; sequence: number }>(() => ({
  message: '',
  sequence: 0,
}))
export function notify(message: string) {
  useNotice.setState((state) => ({ message, sequence: state.sequence + 1 }))
}
