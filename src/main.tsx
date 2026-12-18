import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { CSPProvider } from '@/components/ui/csp-provider'
import './styles/globals.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing catalog root')

createRoot(root).render(<StrictMode><CSPProvider><App /></CSPProvider></StrictMode>)
