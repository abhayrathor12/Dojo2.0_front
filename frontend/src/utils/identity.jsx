import { CreditCard, Fingerprint } from 'lucide-react'

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh',
  'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal',
]

export const ID_TYPES = {
  AADHAAR: { label: 'Aadhaar card', short: 'Aadhaar', icon: Fingerprint, placeholder: '1234 5678 9012', hint: '12-digit Aadhaar number', inputMode: 'numeric' },
  PAN: { label: 'PAN card', short: 'PAN', icon: CreditCard, placeholder: 'ABCDE1234F', hint: '10-character PAN, e.g. ABCDE1234F', inputMode: 'text' },
}

/** Format while typing: Aadhaar as 4-4-4 digits, PAN upper-case alphanumerics. */
export function formatIdInput(type, value) {
  if (type === 'PAN') return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)
  return value.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function idError(type, value) {
  const v = value.replace(/\s/g, '')
  if (type === 'PAN') return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v) ? '' : 'Enter a valid PAN, e.g. ABCDE1234F.'
  return /^\d{12}$/.test(v) ? '' : 'Aadhaar number must be exactly 12 digits.'
}

export const pincodeError = (v) => (/^[1-9]\d{5}$/.test(v) ? '' : 'PIN code must be 6 digits.')

/** Segmented "Aadhaar card | PAN card" picker. */
export function IdTypePicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="ID proof">
      {Object.entries(ID_TYPES).map(([k, t]) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}
          className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
            value === k ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          <t.icon className="h-4 w-4" /> {t.label}
        </button>
      ))}
    </div>
  )
}

/** "Address, State PIN" on one line for display. */
export function fullAddress(u) {
  const tail = [u.state, u.pincode].filter(Boolean).join(' ')
  return [u.address, tail].filter(Boolean).join(', ')
}
