import { LiquidOptions } from './LiquidNavigation'
import { t } from './language'
import type { Appearance, Theme } from './appearance'

const choices: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' }
]

export function AppearanceSettings({ appearance, onChange }: { appearance: Appearance; onChange: (value: Appearance) => void }) {
  return <section className="appearance-panel" aria-labelledby="appearance-heading">
    <h3 id="appearance-heading">{t("Erscheinungsbild")}</h3>
    <fieldset className="appearance-fieldset">
      <legend>{t("Farbschema")}</legend>
      <LiquidOptions label={t('Farbschema')} options={choices.map(choice=>[choice.value,t(choice.label)] as const)}
        selected={appearance.theme} onSelect={theme=>onChange({...appearance,theme})}/>
    </fieldset>
    <label className="glass-setting">
      <span><strong>{t("Glas-Effekte")}</strong><small>{t("Transparenz und Lichtreflexe in der Navigation")}</small></span>
      <input type="checkbox" role="switch" aria-label={t("Glas-Effekte")} checked={appearance.glass}
        onChange={event => onChange({ ...appearance, glass: event.target.checked })} />
    </label>
  </section>
}
