import { useEffect, useMemo, useState } from 'react'
import {
  Wand2,
  Search,
  Plus,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react'
import { api, today } from '../api.js'
import StatCard from '../components/StatCard.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import Empty from '../components/Empty.jsx'
import { useToast } from '../components/Toast.jsx'

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

const BADGE = {
  Breakfast: 'orange',
  Lunch: 'green',
  Dinner: 'purple',
  Snack: 'blue',
}

function guessMealType() {
  const h = new Date().getHours()
  if (h < 11) return 'Breakfast'
  if (h < 16) return 'Lunch'
  if (h < 21) return 'Dinner'
  return 'Snack'
}

export default function Diet() {
  const [date] = useState(today())
  const [meals, setMeals] = useState([])
  const [summary, setSummary] = useState(null)
  const [plan, setPlan] = useState(null)
  const [goal, setGoal] = useState('maintain')
  const [calories, setCalories] = useState('')
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [mealType, setMealType] = useState(guessMealType())
  const [error, setError] = useState('')
  const toast = useToast()

  function load() {
    api.get(`/meals?date=${date}`).then(setMeals).catch(() => {})
    api
      .get('/summary')
      .then((s) => {
        setSummary(s)
        if (!calories) setCalories(String(s.target_calories))
      })
      .catch((e) => setError(e.message))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // food search with tiny debounce
  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }
    const id = setTimeout(() => {
      api
        .get(`/foods?q=${encodeURIComponent(query)}`)
        .then(setResults)
        .catch(() => setResults([]))
    }, 250)
    return () => clearTimeout(id)
  }, [query])

  const totals = useMemo(
    () =>
      meals.reduce(
        (a, m) => ({
          calories: a.calories + m.calories,
          protein: a.protein + m.protein,
          carbs: a.carbs + m.carbs,
          fat: a.fat + m.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 },
      ),
    [meals],
  )

  const target = summary?.target_calories || 2000
  const remaining = Math.max(0, target - totals.calories)

  async function generatePlan() {
    setBusy(true)
    setError('')
    try {
      const res = await api.post('/plan', {
        calories: Number(calories) || target,
        goal,
      })
      setPlan(res)
      toast('Fresh meal plan generated 🍽️', 'info')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function logItem(meal, item) {
    await api.post('/meals', {
      date,
      meal_type: meal,
      name: item.name,
      serving: item.serving,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
    })
    setMeals(await api.get(`/meals?date=${date}`))
    toast(`${item.name} added to ${meal}`)
  }

  async function logFood(food) {
    await logItem(mealType, food)
    setQuery('')
    setResults([])
  }

  async function removeMeal(id) {
    await api.del(`/meals/${id}`)
    setMeals(await api.get(`/meals?date=${date}`))
  }

  return (
    <div>
      {error && <div className="error">{error}</div>}

      {/* ---- today's intake ---- */}
      <div className="grid grid-4">
        <StatCard
          icon={UtensilsCrossed}
          accent="orange"
          label="Eaten today"
          value={`${totals.calories} kcal`}
          sub={`${meals.length} items logged`}
        />
        <StatCard
          icon={Plus}
          accent="green"
          label="Remaining"
          value={`${remaining} kcal`}
          sub={`Target ${target} kcal`}
        />
        <StatCard
          icon={Search}
          accent="blue"
          label="Protein"
          value={`${totals.protein} g`}
          sub={`of ${summary?.macro_targets.protein_g ?? '—'} g`}
        />
        <StatCard
          icon={Wand2}
          accent="purple"
          label="Fat"
          value={`${totals.fat} g`}
          sub={`Carbs ${totals.carbs} g`}
        />
      </div>

      <div className="section">
        <div className="card">
          <div className="macro-row">
            <span>Daily calories</span>
            <b>
              {totals.calories} / {target} kcal
            </b>
          </div>
          <ProgressBar
            value={totals.calories}
            max={target}
            color="var(--orange)"
          />
        </div>
      </div>

      {/* ---- meal plan generator ---- */}
      <div className="section">
        <div className="section-head">
          <div>
            <h2>Smart meal plan</h2>
            <p className="text-muted">
              Generate a full day of meals matched to your calorie goal
            </p>
          </div>
          <div className="chips">
            {[
              ['lose', 'Lose weight'],
              ['maintain', 'Maintain'],
              ['gain', 'Gain muscle'],
            ].map(([v, label]) => (
              <button
                key={v}
                className={'chip' + (goal === v ? ' active' : '')}
                onClick={() => setGoal(v)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="form-grid">
            <div className="field">
              <label>Daily calories</label>
              <input
                type="number"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="e.g. 2000"
              />
            </div>
            <div className="field" style={{ justifyContent: 'end' }}>
              <button className="btn" onClick={generatePlan} disabled={busy}>
                <Wand2 size={16} />
                {busy ? 'Generating…' : 'Generate meal plan'}
              </button>
            </div>
          </div>

          {plan && (
            <div className="grid grid-2 mt-16">
              {plan.meals.map((meal) => (
                <div className="tile" key={meal.type}>
                  <div className="tile-head">
                    <h3>{meal.type}</h3>
                    <span className={`badge ${BADGE[meal.type]}`}>
                      ~{meal.calorie_budget} kcal
                    </span>
                  </div>
                  {meal.items.map((item, i) => (
                    <div className="food-row" key={i}>
                      <div className="grow">
                        <b>{item.name}</b>
                        <small>
                          {item.serving} · {item.calories} kcal · P{' '}
                          {item.protein}g
                        </small>
                      </div>
                      <button
                        className="btn small secondary"
                        onClick={() => logItem(meal.type, item)}
                        title="Add to today's log"
                      >
                        <Plus size={14} /> Log
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ---- food search ---- */}
      <div className="section">
        <div className="section-head">
          <div>
            <h2>Add food</h2>
            <p className="text-muted">Search the food library and log it</p>
          </div>
        </div>

        <div className="card">
          <div className="form-grid">
            <div className="field">
              <label>Search food</label>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. chicken, rice, banana…"
              />
            </div>
            <div className="field">
              <label>Meal</label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
              >
                {MEAL_TYPES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          {results.length > 0 && (
            <div className="list mt-16">
              {results.map((f, i) => (
                <div className="list-item" key={i}>
                  <div className="grow">
                    <div className="title">{f.name}</div>
                    <div className="meta">
                      {f.serving} · P {f.protein}g · C {f.carbs}g · F{' '}
                      {f.fat}g
                    </div>
                  </div>
                  <span className="kcal">{f.calories} kcal</span>
                  <button
                    className="btn small icon-only"
                    onClick={() => logFood(f)}
                    title="Add to log"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {query.trim() && results.length === 0 && (
            <Empty title="No matching food" hint="Try another word." />
          )}
        </div>
      </div>

      {/* ---- today's log ---- */}
      <div className="section">
        <div className="section-head">
          <div>
            <h2>Today's food log</h2>
            <p className="text-muted">
              {meals.length} items · {totals.calories} kcal
            </p>
          </div>
        </div>

        <div className="card">
          {meals.length === 0 ? (
            <Empty
              icon={UtensilsCrossed}
              title="Nothing logged yet"
              hint="Generate a meal plan or search a food above to get started."
            />
          ) : (
            <div className="list">
              {meals.map((m) => (
                <div className="list-item" key={m.id}>
                  <span className={`badge ${BADGE[m.meal_type] || ''}`}>
                    {m.meal_type}
                  </span>
                  <div className="grow">
                    <div className="title">{m.name}</div>
                    <div className="meta">
                      {m.serving} · P {m.protein}g · C {m.carbs}g · F{' '}
                      {m.fat}g
                    </div>
                  </div>
                  <span className="kcal">{m.calories} kcal</span>
                  <button
                    className="btn small ghost icon-only"
                    onClick={() => removeMeal(m.id)}
                    title="Remove"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
