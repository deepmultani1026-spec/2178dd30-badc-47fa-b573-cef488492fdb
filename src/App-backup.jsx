import { useEffect, useMemo, useState } from 'react'
import {
  AppBar, BottomNavigation, BottomNavigationAction, Box, Button, Card,
  CardActionArea, CardContent, CircularProgress, Container, CssBaseline,
  IconButton, Stack, TextField, ThemeProvider, Toolbar, Typography,
  createTheme,
} from '@mui/material'
import {
  ArrowBack, Bookmark, BookmarkBorder, DarkMode, Explore, Favorite,
  LightMode, Search, WifiOff,
} from '@mui/icons-material'
import {
  BrowserRouter, Route, Routes, useLocation, useNavigate, useParams,
} from 'react-router-dom'

const FIELDS = 'name,capital,region,subregion,population,flags,languages,currencies,cca3,area'

function useFavorites() {
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('country-favorites')) || [] }
    catch { return [] }
  })
  useEffect(() => localStorage.setItem('country-favorites', JSON.stringify(favorites)), [favorites])
  const toggle = (code) => setFavorites((items) =>
    items.includes(code) ? items.filter((item) => item !== code) : [...items, code])
  return [favorites, toggle]
}

function CountryCard({ country, favorite, onFavorite }) {
  const navigate = useNavigate()
  return (
    <Card variant="outlined">
      <CardActionArea onClick={() => navigate(`/country/${country.cca3}`)}
        sx={{ display: 'flex', minHeight: 104 }}>
        <Box component="img" src={country.flags?.png || country.flags?.svg}
          alt={`Flag of ${country.name.common}`}
          sx={{ width: 112, height: 104, objectFit: 'cover', flexShrink: 0, bgcolor: 'action.hover' }} />
        <CardContent sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={800} noWrap>{country.name.common}</Typography>
          <Typography variant="body2" color="text.secondary">{country.region}</Typography>
          <Typography variant="caption" color="text.secondary">
            {country.population.toLocaleString()} people
          </Typography>
        </CardContent>
        <IconButton aria-label={favorite ? 'Remove from favourites' : 'Add to favourites'}
          onClick={(event) => { event.stopPropagation(); onFavorite(country.cca3) }}>
          {favorite ? <Favorite color="error" /> : <BookmarkBorder />}
        </IconButton>
      </CardActionArea>
    </Card>
  )
}

function ListScreen({ favorites, toggleFavorite }) {
  const [countries, setCountries] = useState([])
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [region, setRegion] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [validation, setValidation] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    fetch(`https://restcountries.com/v3.1/all?fields=${FIELDS}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`API request failed (${response.status})`)
        return response.json()
      })
      .then(setCountries)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [])

  const submit = (event) => {
    event.preventDefault()
    const trimmed = query.trim()
    if (trimmed && trimmed.length < 2) {
      setValidation('Search must be at least 2 letters.')
      return
    }
    setValidation('')
    setSubmitted(trimmed)
  }

  const visible = useMemo(() => countries
    .filter((country) => region === 'All' || country.region === region)
    .filter((country) => !submitted || country.name.common.toLowerCase().includes(submitted.toLowerCase()))
    .sort((a, b) => a.name.common.localeCompare(b.name.common)), [countries, region, submitted])

  const regions = ['All', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania']
  return (
    <Box>
      <Box component="form" onSubmit={submit} sx={{ mb: 2 }}>
        <TextField fullWidth size="small" label="Search countries" value={query}
          onChange={(event) => setQuery(event.target.value)}
          error={Boolean(validation)} helperText={validation || 'Enter at least 2 letters'}
          InputProps={{ endAdornment:
            <Button type="submit" variant="contained" sx={{ minWidth: 48, px: 1.25 }}>
              <Search />
            </Button>
          }} />
      </Box>
      <Stack direction="row" sx={{ mb: 2, overflowX: 'auto', pb: 0.5 }} spacing={1}>
        {regions.map((item) => (
          <Button key={item} size="small" variant={region === item ? 'contained' : 'outlined'}
            onClick={() => setRegion(item)} sx={{ flexShrink: 0, borderRadius: 20 }}>{item}</Button>
        ))}
      </Stack>
      {loading && <Stack alignItems="center" sx={{ py: 8 }}><CircularProgress /><Typography sx={{ mt: 2 }}>Loading countries...</Typography></Stack>}
      {error && <Card variant="outlined" sx={{ p: 3, textAlign: 'center' }}><Typography variant="h6">Could not load countries</Typography><Typography color="error" sx={{ mt: 1 }}>{error}</Typography></Card>}
      {!loading && !error && visible.length === 0 &&
        <Card variant="outlined" sx={{ p: 4, textAlign: 'center' }}><Search sx={{ fontSize: 40, color: 'text.secondary' }} /><Typography variant="h6" sx={{ mt: 1 }}>No countries found</Typography><Typography variant="body2" color="text.secondary">Try another name or region.</Typography></Card>}
      {!loading && !error && <Stack spacing={1.25}>
        {visible.map((country) => <CountryCard key={country.cca3} country={country}
          favorite={favorites.includes(country.cca3)} onFavorite={toggleFavorite} />)}
      </Stack>}
    </Box>
  )
}

function DetailScreen({ favorites, toggleFavorite }) {
  const { code } = useParams()
  const navigate = useNavigate()
  const [country, setCountry] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetch(`https://restcountries.com/v3.1/alpha/${code}?fields=${FIELDS}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Country not found (${response.status})`)
        return response.json()
      })
      .then((data) => setCountry(Array.isArray(data) ? data[0] : data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [code])

  if (loading) return <Stack alignItems="center" sx={{ py: 8 }}><CircularProgress /></Stack>
  if (error) return <Card variant="outlined" sx={{ p: 3, textAlign: 'center' }}><Typography variant="h6">Could not load country</Typography><Typography color="error" sx={{ mt: 1 }}>{error}</Typography></Card>

  const languages = country.languages ? Object.values(country.languages).join(', ') : 'None'
  const currencies = country.currencies ? Object.values(country.currencies).map((item) => item.name).join(', ') : 'None'
  const favorite = favorites.includes(country.cca3)
  const facts = [
    ['Official name', country.name.official], ['Capital', country.capital?.join(', ') || 'None'],
    ['Region', country.region], ['Subregion', country.subregion || 'None'],
    ['Population', country.population.toLocaleString()], ['Area', `${country.area.toLocaleString()} km²`],
    ['Languages', languages], ['Currencies', currencies],
  ]
  return (
    <Box>
      <IconButton onClick={() => navigate(-1)} aria-label="Go back" sx={{ mb: 1 }}><ArrowBack /></IconButton>
      <Card variant="outlined" sx={{ overflow: 'hidden' }}>
        <Box component="img" src={country.flags?.svg || country.flags?.png} alt={`Flag of ${country.name.common}`}
          sx={{ width: '100%', maxHeight: 220, objectFit: 'cover', display: 'block' }} />
        <CardContent>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h5" fontWeight={900}>{country.name.common}</Typography>
            <IconButton onClick={() => toggleFavorite(country.cca3)}
              aria-label={favorite ? 'Remove from favourites' : 'Add to favourites'}>
              {favorite ? <Favorite color="error" /> : <BookmarkBorder />}
            </IconButton>
          </Stack>
          {facts.map(([label, value]) => (
            <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="body2" color="text.secondary">{label}</Typography>
              <Typography variant="body2" fontWeight={700} align="right">{value}</Typography>
            </Box>
          ))}
        </CardContent>
      </Card>
    </Box>
  )
}

function SavedScreen({ favorites, toggleFavorite }) {
  const [countries, setCountries] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!favorites.length) { setCountries([]); setLoading(false); return }
    setLoading(true)
    fetch(`https://restcountries.com/v3.1/alpha?codes=${favorites.join(',')}&fields=${FIELDS}`)
      .then((response) => response.ok ? response.json() : [])
      .then(setCountries)
      .finally(() => setLoading(false))
  }, [favorites])
  return (
    <Box>
      <Typography variant="h5" fontWeight={900} sx={{ mb: 2 }}>Saved countries</Typography>
      {loading ? <Stack alignItems="center" sx={{ py: 8 }}><CircularProgress /></Stack> :
        countries.length === 0 ?
          <Card variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
            <Bookmark sx={{ fontSize: 44, color: 'text.secondary' }} />
            <Typography variant="h6" sx={{ mt: 1 }}>No saved countries</Typography>
            <Typography variant="body2" color="text.secondary">Tap the bookmark on a country to save it here.</Typography>
          </Card> :
          <Stack spacing={1.25}>{countries.map((country) =>
            <CountryCard key={country.cca3} country={country} favorite
              onFavorite={toggleFavorite} />)}</Stack>}
    </Box>
  )
}

function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('country-theme') === 'dark')
  const [favorites, toggleFavorite] = useFavorites()
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const goOnline = () => setOnline(true), goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline); window.addEventListener('offline', goOffline)
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline) }
  }, [])
  useEffect(() => localStorage.setItem('country-theme', darkMode ? 'dark' : 'light'), [darkMode])
  const theme = useMemo(() => createTheme({
    palette: { mode: darkMode ? 'dark' : 'light', primary: { main: '#1565c0' }, secondary: { main: '#00acc1' } },
    shape: { borderRadius: 12 }, typography: { fontFamily: 'Inter, Arial, sans-serif' },
  }), [darkMode])
  const active = location.pathname.startsWith('/saved') ? '/saved' :
    location.pathname.startsWith('/country') ? '/' : location.pathname

  return (
    <ThemeProvider theme={theme}><CssBaseline />
      <AppBar position="sticky" elevation={0}>
        <Toolbar><Explore sx={{ mr: 1 }} /><Typography variant="h6" fontWeight={900} sx={{ flexGrow: 1 }}>Atlas</Typography>
          <IconButton color="inherit" onClick={() => setDarkMode((value) => !value)} aria-label="Toggle dark mode">
            {darkMode ? <LightMode /> : <DarkMode />}
          </IconButton>
        </Toolbar>
      </AppBar>
      {!online && <Box sx={{ bgcolor: 'warning.main', color: 'warning.contrastText', px: 2, py: 1 }}>
        <Stack direction="row" justifyContent="center" alignItems="center" spacing={1}><WifiOff fontSize="small" /><Typography variant="body2" fontWeight={700}>You are offline</Typography></Stack>
      </Box>}
      <Container maxWidth="sm" sx={{ px: 2, pt: 2, pb: 11 }}>
        <Routes>
          <Route path="/" element={<ListScreen favorites={favorites} toggleFavorite={toggleFavorite} />} />
          <Route path="/country/:code" element={<DetailScreen favorites={favorites} toggleFavorite={toggleFavorite} />} />
          <Route path="/saved" element={<SavedScreen favorites={favorites} toggleFavorite={toggleFavorite} />} />
          <Route path="*" element={<ListScreen favorites={favorites} toggleFavorite={toggleFavorite} />} />
        </Routes>
      </Container>
      <BottomNavigation showLabels value={active} onChange={(_, value) => navigate(value)}
        sx={{ position: 'fixed', bottom: 0, left: 0, right: 0, borderTop: '1px solid', borderColor: 'divider', zIndex: 1200 }}>
        <BottomNavigationAction label="Explore" value="/" icon={<Explore />} />
        <BottomNavigationAction label="Saved" value="/saved" icon={<Bookmark />} />
      </BottomNavigation>
    </ThemeProvider>
  )
}

export default function App() {
  return <BrowserRouter><AppShell /></BrowserRouter>
}
