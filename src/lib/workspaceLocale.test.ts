import { describe, expect, it } from 'vitest'
import { workspaceText } from './workspaceLocale'

describe('Odoo workspace vocabulary', () => {
  it('preserves existing English selectors and role labels', () => {
    expect(workspaceText('en', 'Sales Order confirmed')).toBe('Sales Order confirmed')
    expect(workspaceText('en', 'Send by Email')).toBe('Send by Email')
    expect(workspaceText('en', 'Warehouse operator')).toBe('Warehouse operator')
  })
  it('localizes workflow statuses, actions and roles independently from persisted codes', () => {
    expect(workspaceText('fr', 'Draft quotation')).toBe('Devis brouillon')
    expect(workspaceText('fr', 'RFQ Sent')).toBe('Demande de prix envoyée')
    expect(workspaceText('fr', 'Sales manager')).toBe('Responsable commercial')
    expect(workspaceText('fr', 'Ready')).toBe('Prêt')
    expect(workspaceText('fr', 'Register Payment')).toBe('Enregistrer un paiement')
  })
  it('never coerces unknown or prototype-inherited strings', () => {
    expect(workspaceText('fr', 'Riverside Labs')).toBe('Riverside Labs')
    expect(workspaceText('fr', 'WH/OUT/00010')).toBe('WH/OUT/00010')
    expect(workspaceText('fr', 'constructor')).toBe('constructor')
  })
})
