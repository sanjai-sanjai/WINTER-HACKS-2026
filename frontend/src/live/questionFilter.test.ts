import { shouldAskQuestion } from './questionFilter'

describe('shouldAskQuestion', () => {
  it('blocks within 30s', () => {
    expect(shouldAskQuestion('Aanch kitni rakhni hai?', [], 20)).toBe(false)
  })
  it('blocks near-duplicate "Kitna ghee daala?" vs "Kitna ghee daala aapne?"', () => {
    expect(shouldAskQuestion('Kitna ghee daala aapne?', ['Kitna ghee daala?'], 60)).toBe(false)
  })
  it('allows new question after 30s', () => {
    expect(shouldAskQuestion('Doodh kitni der pakana hai?', ['Kitna ghee daala?'], 31)).toBe(true)
  })
  it('blocks empty question', () => {
    expect(shouldAskQuestion('   ', [], 99)).toBe(false)
  })
})
