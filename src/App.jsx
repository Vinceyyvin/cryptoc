import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import '../src/styles/App.css'
import '../src/styles/Media.css'
import { useCryptoData, useFavoritesData } from './Api.jsx'
import TermsCondition from './Terms_Condition.jsx'
import PrivacyPolicy from './PrivacyPolicy.jsx'
import ExportData from './Export_Data.jsx'
import Modal from './Modal.jsx'
import { TOTAL_ITEMS, TOTAL_PAGES } from '../Controllers/constants.js'

const Nav = () => {
  const [currency, setCurrency] = useState('USD')
  const [currentPage, setCurrentPage] = useState(1)
  const [showTerms, setShowTerms] = useState(() => {
    return localStorage.getItem('termsAccepted') !== 'true'
  })
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const [isFirstVisit] = useState(() => {
    return localStorage.getItem('termsAccepted') !== 'true'
  })
  
  return (
    <div>
      <TermsCondition 
        isOpen={showTerms} 
        onClose={() => setShowTerms(false)}
        showCloseButton={!isFirstVisit}
      />
      <PrivacyPolicy 
        isOpen={showPrivacy} 
        onClose={() => setShowPrivacy(false)}
      />
      <ExportData 
        isOpen={showExport}
        onClose={() => setShowExport(false)}
        currency={currency}
        currentPage={currentPage}
      />
      <nav className="navbar">
        <div className="brand-container">
          <div className="brand">Cryptococcus</div>
          <div className="sub-brand">Cryptocurrency Tracker</div>
        </div>
        <Buttons 
          currency={currency} 
          setCurrency={setCurrency}
          onExport={() => setShowExport(true)}
        />
      </nav>
      <Table currency={currency} currentPage={currentPage} />
      <Pagination 
        currentPage={currentPage} 
        setCurrentPage={setCurrentPage}
        onShowPrivacy={() => setShowPrivacy(true)}
      />
    </div>
  )
}

const Buttons = ({ currency, setCurrency, onExport }) => {
  return (
    <div className="nav-controls">
      <button className="export-btn" onClick={onExport}>Export Data</button>
      <select className="currency-dropdown" value={currency} onChange={(e) => setCurrency(e.target.value)}>
        <option value="USD">USD</option>
        <option value="PHP">PHP</option>
        <option value="KRW">KRW</option>
        <option value="VND">VND</option>
      </select>
    </div>
  )
}

const Table = ({ currency, currentPage }) => {
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('cryptoFavorites')
    return saved ? JSON.parse(saved) : []
  })
  const [priceFlashes, setPriceFlashes] = useState({})
  const [changeDeltas, setChangeDeltas] = useState({})
  const [selectedCryptoId, setSelectedCryptoId] = useState(null)
  const [selectedCryptoFallback, setSelectedCryptoFallback] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [animatingFavorites, setAnimatingFavorites] = useState({})
  const [showFavoritesCards, setShowFavoritesCards] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeSearchQuery, setActiveSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const previousPrices = useRef({})
  const previousChanges = useRef({})
  const previousFavoritesData = useRef({})
  const favoritePriceRefs = useRef({})
  const { data: cryptoData, loading, error } = useCryptoData(currency, currentPage)
  const tableDataById = useMemo(
    () => new Map(cryptoData.map((crypto) => [String(crypto.id), crypto])),
    [cryptoData]
  )
  
  // Get live data for favorites
  const favoriteIds = useMemo(() => favorites.map(fav => fav.id), [favorites])
  const offPageFavoriteIds = useMemo(
    () => favoriteIds.filter((id) => !tableDataById.has(String(id))),
    [favoriteIds, tableDataById]
  )
  const { data: liveFavoritesData } = useFavoritesData(offPageFavoriteIds, currency)
  
  // Merge live data with stored favorites
  const liveFavoritesById = useMemo(
    () => new Map(liveFavoritesData.map((crypto) => [String(crypto.id), crypto])),
    [liveFavoritesData]
  )

  const displayFavorites = useMemo(() => {
    return favorites.map((favorite) => {
      return tableDataById.get(String(favorite.id)) || liveFavoritesById.get(String(favorite.id)) || favorite
    })
  }, [favorites, liveFavoritesById, tableDataById])

  const displayFavoritesById = useMemo(
    () => new Map(displayFavorites.map((crypto) => [String(crypto.id), crypto])),
    [displayFavorites]
  )

  const searchResultsById = useMemo(
    () => new Map(searchResults.map((crypto) => [String(crypto.id), crypto])),
    [searchResults]
  )

  const selectedCrypto = useMemo(() => {
    if (selectedCryptoId === null) {
      return null
    }

    const selectedId = String(selectedCryptoId)

    return (
      tableDataById.get(selectedId) ||
      displayFavoritesById.get(selectedId) ||
      searchResultsById.get(selectedId) ||
      selectedCryptoFallback ||
      null
    )
  }, [displayFavoritesById, searchResultsById, selectedCryptoFallback, selectedCryptoId, tableDataById])

  const fitFavoritePriceText = useCallback(() => {
    Object.values(favoritePriceRefs.current).forEach((element) => {
      if (!element) {
        return
      }

      // Reset to CSS-defined max size before re-fitting.
      element.style.fontSize = ''

      const computed = window.getComputedStyle(element)
      let size = parseFloat(computed.fontSize)
      const minSizeVar = parseFloat(computed.getPropertyValue('--favorite-price-min-size'))
      const minSize = Number.isFinite(minSizeVar) ? minSizeVar : 3

      while (element.scrollWidth > element.clientWidth && size > minSize) {
        size -= 0.25
        element.style.fontSize = `${size}px`
      }
    })
  }, [])

  useEffect(() => {
    fitFavoritePriceText()

    const onResize = () => {
      fitFavoritePriceText()
    }

    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
    }
  }, [displayFavorites, currency, fitFavoritePriceText])

  // Trigger wave animation when favorites data updates
  useEffect(() => {
    if (displayFavorites.length > 0) {
      const newAnimations = {}
      
      displayFavorites.forEach((crypto) => {
        const prevData = previousFavoritesData.current[crypto.id]
        
        // Check if price or change has updated
        if (prevData && (prevData.price !== crypto.price || prevData.change !== crypto.change)) {
          newAnimations[crypto.id] = true
          
          // Remove animation after 2 seconds
          setTimeout(() => {
            setAnimatingFavorites(prev => {
              const updated = { ...prev }
              delete updated[crypto.id]
              return updated
            })
          }, 2000)
        }
        
        // Update previous data
        previousFavoritesData.current[crypto.id] = {
          price: crypto.price,
          change: crypto.change
        }
      })
      
      if (Object.keys(newAnimations).length > 0) {
        setTimeout(() => {
          setAnimatingFavorites(prev => ({ ...prev, ...newAnimations }))
        }, 0)
      }
    }
  }, [displayFavorites])

  // Save favorites to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('cryptoFavorites', JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    if (cryptoData && cryptoData.length > 0) {
      const newFlashes = {}
      const newDeltas = {}
      
      cryptoData.forEach((crypto) => {
        const prevPrice = previousPrices.current[crypto.id]
        const prevChange = previousChanges.current[crypto.id]
        
        // Track price changes
        if (prevPrice !== undefined && prevPrice !== crypto.price) {
          // Price changed
          newFlashes[crypto.id] = crypto.price > prevPrice ? 'up' : 'down'
          
          // Remove flash after 1000ms (1 second)
          setTimeout(() => {
            setPriceFlashes(prev => {
              const updated = { ...prev }
              delete updated[crypto.id]
              return updated
            })
          }, 1000)
        }
        
        // Track 24h change delta
        if (prevChange !== undefined && prevChange !== crypto.change) {
          const delta = crypto.change - prevChange
          newDeltas[crypto.id] = {
            value: delta,
            direction: delta > 0 ? 'up' : 'down'
          }
          
          // Remove delta after 2000ms (2 seconds)
          setTimeout(() => {
            setChangeDeltas(prev => {
              const updated = { ...prev }
              delete updated[crypto.id]
              return updated
            })
          }, 2000)
        }
        
        // Update previous values
        previousPrices.current[crypto.id] = crypto.price
        previousChanges.current[crypto.id] = crypto.change
      })
      
      if (Object.keys(newFlashes).length > 0) {
        // Schedule state update after current render
        setTimeout(() => {
          setPriceFlashes(prev => ({ ...prev, ...newFlashes }))
        }, 0)
      }
      
      if (Object.keys(newDeltas).length > 0) {
        // Schedule state update after current render
        setTimeout(() => {
          setChangeDeltas(prev => ({ ...prev, ...newDeltas }))
        }, 0)
      }
    }
  }, [cryptoData])

  const toggleFavorite = (crypto, e) => {
    e.stopPropagation()
    setFavorites(prev => {
      const isAlreadyFavorite = prev.some(fav => fav.id === crypto.id)
      
      if (isAlreadyFavorite) {
        // Remove from favorites
        return prev.filter(fav => fav.id !== crypto.id)
      } else {
        // Check if limit reached
        if (prev.length >= 25) {
          alert('Maximum 25 favorites allowed!')
          return prev
        }
        // Add to favorites
        return [...prev, crypto]
      }
    })
  }

  const handleRowClick = (crypto) => {
    setSelectedCryptoId(String(crypto.id))
    setSelectedCryptoFallback(crypto)
    setShowModal(true)
  }

  const formatPrice = (price) => {
    // Show decimals only if needed (not .00)
    const decimalPart = price % 1;
    const hasDecimals = decimalPart !== 0 && decimalPart >= 0.01;
    
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0
    }).format(price)
  }

  const formatMarketCap = (marketCap) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      notation: 'compact',
      maximumFractionDigits: 2
    }).format(marketCap)
  }

  const formatChange = (change) => {
    const sign = change >= 0 ? '+' : ''
    return `${sign}${change.toFixed(2)}%`
  }

  const handleSearch = async () => {
    const query = searchQuery.trim().toLowerCase()

    if (!query) {
      setActiveSearchQuery('')
      setSearchResults([])
      return
    }

    setIsSearching(true)

    try {
      const response = await fetch(`/api/crypto?start=1&limit=${TOTAL_ITEMS}&convert=${currency}`)
      const payload = await response.json()

      const matches = (payload.data || [])
        .filter((coin) => {
          const name = (coin.name || '').toLowerCase()
          const symbol = (coin.symbol || '').toLowerCase()
          return name.includes(query) || symbol.includes(query)
        })
        .map((coin) => ({
          rank: coin.cmc_rank,
          id: coin.id,
          name: coin.name,
          symbol: coin.symbol,
          price: coin.quote[currency].price,
          change: coin.quote[currency].percent_change_24h,
          marketCap: coin.quote[currency].market_cap,
          icon: `https://s2.coinmarketcap.com/static/img/coins/64x64/${coin.id}.png`,
          volume_24h: coin.quote[currency].volume_24h,
          volume_24h_reported: coin.quote[currency].volume_24h_reported,
          volume_7d: coin.quote[currency].volume_7d,
          volume_7d_reported: coin.quote[currency].volume_7d_reported,
          volume_30d: coin.quote[currency].volume_30d,
          volume_30d_reported: coin.quote[currency].volume_30d_reported,
          volume_change_24h: coin.quote[currency].volume_change_24h,
          percent_change_1h: coin.quote[currency].percent_change_1h,
          percent_change_24h: coin.quote[currency].percent_change_24h,
          percent_change_7d: coin.quote[currency].percent_change_7d,
          percent_change_30d: coin.quote[currency].percent_change_30d,
          percent_change_60d: coin.quote[currency].percent_change_60d,
          percent_change_90d: coin.quote[currency].percent_change_90d
        }))

      setActiveSearchQuery(query)
      setSearchResults(matches)
    } catch (searchError) {
      console.error('Search failed:', searchError)
      alert('Search failed. Please try again.')
    } finally {
      setIsSearching(false)
    }
  }

  const clearSearch = () => {
    setSearchQuery('')
    setActiveSearchQuery('')
    setSearchResults([])
  }

  const tableRows = activeSearchQuery ? searchResults : cryptoData

  if (loading) {
    return (
      <div className="table-container">
        <div className="loading">Loading cryptocurrency data...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="table-container">
        <div className="error">Error: {error}</div>
      </div>
    )
  }

  return (
    <div className="table-container">
      <div className="search-container">
        <input
          type="text"
          className="search-input"
          placeholder="Search crypto by name or symbol"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleSearch()
            }
          }}
        />
        <button className="search-btn" onClick={handleSearch} disabled={isSearching}>
          {isSearching ? 'Searching...' : 'Search'}
        </button>
        {activeSearchQuery && (
          <button className="clear-search-btn" onClick={clearSearch}>
            Clear
          </button>
        )}
      </div>

      {activeSearchQuery && (
        <div className="search-results-info">
          Showing {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{activeSearchQuery}"
        </div>
      )}

      <Modal 
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setSelectedCryptoId(null)
          setSelectedCryptoFallback(null)
        }}
        crypto={selectedCrypto}
        currency={currency}
      />
      
      {/* Favorites Grid */}
      {favorites.length > 0 && (
        <div className="favorites-section">
          <div className="favorites-header">
            <div className="favorites-header-row">
              <h3>My Favorites ({favorites.length}/25)</h3>
              <button
                type="button"
                className="favorites-view-toggle-btn"
                onClick={() => setShowFavoritesCards((prev) => !prev)}
                aria-pressed={showFavoritesCards}
              >
                {showFavoritesCards ? 'Hide Cards' : 'Show Cards'}
              </button>
            </div>
          </div>
          {showFavoritesCards && (
            <div className="favorites-grid">
              {displayFavorites.map((crypto) => (
                <div 
                  key={crypto.id} 
                  className="favorite-card"
                  onClick={() => handleRowClick(crypto)}
                >
                  {animatingFavorites[crypto.id] && (
                    <div className="wave-fill-overlay">
                      <div className="wave"></div>
                    </div>
                  )}
                  <div className="favorite-rank">#{crypto.rank}</div>
                  <button 
                    className="remove-favorite-btn"
                    onClick={(e) => toggleFavorite(crypto, e)}
                    title="Remove from favorites"
                  >
                    ×
                  </button>
                  <img src={crypto.icon} alt={crypto.name} className="favorite-icon" />
                  <div className="favorite-name">{crypto.name}</div>
                  <div className="favorite-symbol">{crypto.symbol}</div>
                  <div
                    className="favorite-price"
                    ref={(element) => {
                      if (element) {
                        favoritePriceRefs.current[crypto.id] = element
                      } else {
                        delete favoritePriceRefs.current[crypto.id]
                      }
                    }}
                  >
                    {formatPrice(crypto.price)}
                  </div>
                  <div className={`favorite-change ${crypto.change >= 0 ? 'positive' : 'negative'}`}>
                    {formatChange(crypto.change)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      {/* <div style={{ 
        textAlign: 'right', 
        fontSize: '0.85rem', 
        color: '#888', 
        marginBottom: '8px',
        padding: '0 16px'
      }}>
        Last updated: {new Date(lastFetch).toLocaleTimeString()}
      </div> */}
      <table className="crypto-table">
        <thead>
          <tr>
            <th>Favorite</th>
            <th>Rank</th>
            <th>Icon</th>
            <th>Name</th>
            <th>Symbol</th>
            <th>Price</th>
            <th>24h Change</th>
            <th>Market Cap</th>
          </tr>
        </thead>
        <tbody>
          {tableRows.map((crypto) => (
            <tr 
              key={crypto.rank}
              onClick={() => handleRowClick(crypto)}
              style={{ cursor: 'pointer' }}
            >
              <td onClick={(e) => e.stopPropagation()}>
                <span 
                  className={`star ${favorites.some(fav => fav.id === crypto.id) ? 'active' : ''}`}
                  onClick={(e) => toggleFavorite(crypto, e)}
                >
                  ☆
                </span>
              </td>
              <td>{crypto.rank}</td>
              <td className="icon-cell">
                <img src={crypto.icon} alt={crypto.name} className="crypto-icon" />
              </td>
              <td>{crypto.name}</td>
              <td>{crypto.symbol}</td>
              <td className={priceFlashes[crypto.id] ? `price-flash-${priceFlashes[crypto.id]}` : ''}>
                {formatPrice(crypto.price)}
              </td>
              <td className={changeDeltas[crypto.id] 
                ? (changeDeltas[crypto.id].direction === 'up' ? 'change-positive' : 'change-negative')
                : (crypto.change >= 0 ? 'change-positive' : 'change-negative')
              }>
                {changeDeltas[crypto.id] 
                  ? `${changeDeltas[crypto.id].direction === 'up' ? '↑' : '↓'} (${changeDeltas[crypto.id].value >= 0 ? '+' : ''}${changeDeltas[crypto.id].value.toFixed(2)}%)`
                  : formatChange(crypto.change)
                }
              </td>
              <td>{formatMarketCap(crypto.marketCap)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const Pagination = ({ currentPage, setCurrentPage, onShowPrivacy }) => {
  const [jumpPage, setJumpPage] = useState('')
  const [isShaking, setIsShaking] = useState(false)
  const totalPages = TOTAL_PAGES

  const handleInputChange = (e) => {
    const value = e.target.value
    setJumpPage(value)
    
    const page = parseInt(value)
    if (value !== '' && (page > totalPages || page < 1)) {
      setIsShaking(true)
      setTimeout(() => setIsShaking(false), 500)
    }
  }

  const handleJump = () => {
    const page = parseInt(jumpPage)
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
      setJumpPage('')
    }
  }

  const renderPageNumbers = () => {
    const pages = []
    
    // Mobile inline styles for small buttons (smaller than Go button)
    const mobileButtonStyle = window.innerWidth <= 550 ? {
      padding: '4px 8px',
      fontSize: '10px',
      minWidth: '32px',
      maxWidth: '45px',
      lineHeight: '1.4'
    } : {}
    
    // Previous button
    pages.push(
      <button 
        key="prev" 
        className="page-btn" 
        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        style={mobileButtonStyle}
      >
        Prev
      </button>
    )
    
    // Always show first page
    pages.push(
      <button 
        key={1} 
        className={`page-btn ${currentPage === 1 ? 'active' : ''}`} 
        onClick={() => setCurrentPage(1)}
        style={mobileButtonStyle}
      >
        1
      </button>
    )
    
    // Show pages 2-6 when on early pages (1-4)
    if (currentPage <= 4) {
      for (let i = 2; i <= Math.min(6, totalPages); i++) {
        pages.push(
          <button 
            key={i} 
            className={`page-btn ${currentPage === i ? 'active' : ''}`} 
            onClick={() => setCurrentPage(i)}
            style={mobileButtonStyle}
          >
            {i}
          </button>
        )
      }
      if (totalPages > 6) {
        pages.push(<span key="dots" className="dots">...</span>)
      }
    } 
    // Show last 6 pages when on late pages
    else if (currentPage >= totalPages - 3) {
      pages.push(<span key="dots" className="dots">...</span>)
      for (let i = Math.max(2, totalPages - 5); i <= totalPages; i++) {
        pages.push(
          <button 
            key={i} 
            className={`page-btn ${currentPage === i ? 'active' : ''}`} 
            onClick={() => setCurrentPage(i)}
            style={mobileButtonStyle}
          >
            {i}
          </button>
        )
      }
    }
    // Show middle pages with dots on both sides
    else {
      pages.push(<span key="dots1" className="dots">...</span>)
      
      for (let i = currentPage - 2; i <= currentPage + 2; i++) {
        if (i > 1 && i < totalPages) {
          pages.push(
            <button 
              key={i} 
              className={`page-btn ${currentPage === i ? 'active' : ''}`} 
              onClick={() => setCurrentPage(i)}
              style={mobileButtonStyle}
            >
              {i}
            </button>
          )
        }
      }
      
      pages.push(<span key="dots2" className="dots">...</span>)
      
      // Show last page
      pages.push(
        <button 
          key={totalPages} 
          className={`page-btn ${currentPage === totalPages ? 'active' : ''}`} 
          onClick={() => setCurrentPage(totalPages)}
          style={mobileButtonStyle}
        >
          {totalPages}
        </button>
      )
    }
    
    // Next button
    pages.push(
      <button 
        key="next" 
        className="page-btn" 
        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        style={mobileButtonStyle}
      >
        Next
      </button>
    )
    
    return pages
  }

  return (
    <div className="pagination-container">
      <div className="pagination-buttons">
        {renderPageNumbers()}
      </div>
      <div className="jump-section">
        <label className="jump-label">Jump to page:</label>
        <div className="jump-controls">
          <input 
            type="text" 
            className={`jump-input ${isShaking ? 'shake' : ''}`}
            placeholder={`1-${TOTAL_PAGES}`}
            value={jumpPage}
            onChange={handleInputChange}
            onKeyDown={(e) => e.key === 'Enter' && handleJump()}
          />
          <button className="go-btn" onClick={handleJump}>Go</button>
        </div>
      </div>
      <div className="page-info-container">
        <span className="privacy-link" onClick={onShowPrivacy}>Privacy Policy</span>
        <div className="page-info">Page {currentPage} of {totalPages}</div>
      </div>
    </div>
  )
}

export default Nav 