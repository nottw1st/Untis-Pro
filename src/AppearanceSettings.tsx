import type { Appearance, Theme } from './appearance'

const choices: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' }
]

export function AppearanceSettings({ appearance, onChange }: { appearance: Appearance; onChange: (value: Appearance) => void }) {
  return <section className="appearance-panel" aria-labelledby="appearance-heading">
    <h3 id="appearance-heading">Erscheinungsbild</h3>
    <fieldset className="appearance-fieldset">
      <legend>Farbschema</legend>
      <div className="appearance-options">
        {choices.map(({ value, label }) => <label key={value} className="appearance-option">
          <input type="radio" name="appearance-theme" value={value} checked={appearance.theme === value}
            onChange={() => onChange({ ...appearance, theme: value })} />
          <span className={`appearance-preview ${value}`} aria-hidden="true"><i /><i /><i /></span>
          <span>{label}</span>
        </label>)}
      </div>
    </fieldset>
    <label className="glass-setting">
      <span><strong>Glas-Effekte</strong><small>Transparenz und Lichtreflexe in der Navigation</small></span>
      <input type="checkbox" role="switch" aria-label="Glas-Effekte" checked={appearance.glass}
        onChange={event => onChange({ ...appearance, glass: event.target.checked })} />
    </label>
  </section>
}
