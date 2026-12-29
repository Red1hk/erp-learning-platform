import { describe, expect, it } from 'vitest'
import { localizedLessons, localizedTracks } from './lessons-fr'
import { lessons, referenceActions, tracks } from './lessons'
import { dispatch, evaluate, seedState } from '../lib/simulation'
import { translateMessage, t } from '../lib/i18n'

describe('French curriculum', () => {
  it('retains the original English content and every platform identity', () => {
    expect(localizedLessons('en')).toBe(lessons)
    expect(localizedTracks('en')).toBe(tracks)
    expect(localizedTracks('fr').map(track => [track.id, track.status, track.lessonIds, track.officialResource.url]))
      .toEqual(tracks.map(track => [track.id, track.status, track.lessonIds, track.officialResource.url]))
    expect(t('fr','Welcome','Bienvenue')).toBe('Bienvenue')
    expect(t('en','Welcome','Bienvenue')).toBe('Welcome')
  })
  it.each(lessons.map(lesson=>[lesson.id,lesson] as const))('%s has complete presentation copy and preserves every business field', (_, canonical) => {
    const translated = localizedLessons('fr').find(lesson=>lesson.id===canonical.id)!
    expect(translated).toBeDefined()
    for (const key of ['id','revision','platform','productVersion','level','minutes','role','prerequisites','section','seed','actions','verification','technical'] as const)
      expect(translated[key]).toEqual(canonical[key])
    for (const key of ['title','businessContext','ticket','objective','recap','edition'] as const)
      expect(translated[key]).not.toBe(canonical[key])
    for (const key of ['steps','hints','solution','assumptions','vocabulary'] as const) {
      expect(translated[key]).toHaveLength(canonical[key]!.length)
      translated[key]!.forEach((item, i)=>expect(item).not.toEqual(canonical[key]![i]))
    }
    expect(translated.sources.map(source=>source.url)).toEqual(canonical.sources.map(source=>source.url))
    translated.sources.forEach((source,i)=>{
      expect(source.title).not.toBe(canonical.sources[i].title)
      expect(source.note).not.toBe(canonical.sources[i].note)
    })
    expect(translated.criteria.map(({label,...criterion})=>criterion)).toEqual(canonical.criteria.map(({label,...criterion})=>criterion))
    translated.criteria.forEach((criterion,i)=>expect(criterion.label).not.toBe(canonical.criteria[i].label))
    for (const note of canonical.seed.notes) expect(translateMessage('fr',note)).not.toBe(note)
    for (const event of canonical.seed.history) expect(translateMessage('fr',event.message)).not.toBe(event.message)
    let state = seedState(translated)
    for (const action of referenceActions[canonical.id]) {
      const result = dispatch(state,action,translated)
      expect(result.ok).toBe(true)
      expect(translateMessage('fr',result.message),result.message).not.toBe(result.message)
      expect(translateMessage('en',result.message)).toBe(result.message)
      state=result.state
    }
    expect(evaluate(state,translated.criteria).every(check=>check.passed)).toBe(true)
    expect(evaluate(state,canonical.criteria).every(check=>check.passed)).toBe(true)
  })

  it('localizes dynamic business values faithfully and keeps unknown text', () => {
    expect(translateMessage('fr','Quotation updated: 5280.00 EUR. Previous approval is no longer valid. Send the updated quotation before confirming.'))
      .toContain('L’approbation précédente n’est plus valable.')
    expect(translateMessage('fr','RFQ sent to Cedar Components for 1440.00 EUR. This is a simulated vendor communication.'))
      .toContain('Cedar Components pour 1\u202f440,00 EUR')
    expect(translateMessage('fr','Manager authorized the 12.5% discount directly; no additional approval required. Sales order confirmed. 12 of 30 units are on hand. Reserve stock in the warehouse.'))
      .toContain('12,5 %')
    expect(translateMessage('fr','Only 5 unit(s) remain to receive against the purchase order.')).toContain('5 unité(s)')
    expect(translateMessage('fr','Unknown original custom message.')).toBe('Unknown original custom message.')
  })
})
