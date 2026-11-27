import Decimal from 'decimal.js'

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP })

export type DecimalString = string

export const eth = (value: DecimalString | number) => new Decimal(value)
export const addEth = (...values: DecimalString[]) => values.reduce((sum, value) => sum.plus(value), new Decimal(0)).toFixed()
export const multiplyEth = (value: DecimalString, quantity: number) => eth(value).times(quantity).toFixed()
export const formatEth = (value: DecimalString) => `${eth(value).toFixed(3)} ETH`
