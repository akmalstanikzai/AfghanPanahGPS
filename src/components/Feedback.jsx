export default function Feedback({ type = 'error', className = '', children }) {
  const success = type === 'success'
  return <div role={success ? 'status' : 'alert'} className={`rounded-xl border px-4 py-3 text-sm ${success ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'} ${className}`}>{children}</div>
}
