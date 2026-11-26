import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Diet from './pages/Diet.jsx'
import Workouts from './pages/Workouts.jsx'
import Steps from './pages/Steps.jsx'
import Sleep from './pages/Sleep.jsx'
import Routine from './pages/Routine.jsx'
import Vitals from './pages/Vitals.jsx'
import Progress from './pages/Progress.jsx'
import Profile from './pages/Profile.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/diet" element={<Diet />} />
        <Route path="/workouts" element={<Workouts />} />
        <Route path="/steps" element={<Steps />} />
        <Route path="/sleep" element={<Sleep />} />
        <Route path="/routine" element={<Routine />} />
        <Route path="/vitals" element={<Vitals />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/profile" element={<Profile />} />
      </Route>
    </Routes>
  )
}
