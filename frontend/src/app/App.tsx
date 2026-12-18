import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { LanguageProvider } from '../i18n/LanguageProvider'
import { Layout } from './Layout'
import { Placeholder } from './Placeholder'
import { HomePage } from '../home/HomePage'
import { RecordSetupPage } from '../record/RecordSetupPage'
import { RecordPage } from '../record/RecordPage'
import { ProcessingPage } from '../recipes/ProcessingPage'
import { RecipePage } from '../recipes/RecipePage'
import { SavedRecipesPage } from '../recipes/SavedRecipesPage'
import { RecipeBookPage } from '../recipe-book/RecipeBookPage'

export function AppRoutes() {
  return (
    <Routes>
      {/* Full-screen camera experiences sit outside the nav layout */}
      <Route path="/record/live/:draftId" element={<RecordPage />} />
      <Route path="/recipes/:id/cook" element={<Placeholder name="Let's start cooking" />} />
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/record" element={<RecordSetupPage />} />
        <Route path="/recipes" element={<SavedRecipesPage />} />
        <Route path="/recipes/:id" element={<RecipePage />} />
        <Route path="/recipes/:id/processing" element={<ProcessingPage />} />
        <Route path="/recipes/:id/book" element={<RecipeBookPage />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </LanguageProvider>
  )
}
