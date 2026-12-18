import { dataUrlToBlob, loadDraft, saveDraft } from './draft'

describe('record draft', () => {
  it('round-trips through sessionStorage', () => {
    const id = saveDraft({ dishName: 'Halwa', teacherName: 'Kamla', teacherRelation: 'Nani', teacherPhotoDataUrl: 'data:image/png;base64,AA==' })
    expect(loadDraft(id)?.dishName).toBe('Halwa')
  })
  it('returns null for unknown draft', () => {
    expect(loadDraft('nope')).toBeNull()
  })
  it('converts data URL to Blob with mime', () => {
    const b = dataUrlToBlob('data:image/png;base64,AAEC')
    expect(b.type).toBe('image/png')
    expect(b.size).toBe(3)
  })
})
