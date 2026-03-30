import { useEffect, useState } from 'react'
import axios from 'axios'
import './styles/ExportModal.css'
import { TOTAL_PAGES, TOTAL_ITEMS } from '../Controllers/constants'
import useBodyScrollLock from './hooks/useBodyScrollLock'

const ExportData = ({ isOpen, onClose, currency, currentPage }) => {
  const [exportType, setExportType] = useState('all-data')
  const [isExporting, setIsExporting] = useState(false)
  const [favoritesCount, setFavoritesCount] = useState(0)
  const [selectedCoinIds, setSelectedCoinIds] = useState([])
  const [availableCoins, setAvailableCoins] = useState([])
  const [coinSearchQuery, setCoinSearchQuery] = useState('')
  const [isLoadingCoins, setIsLoadingCoins] = useState(false)
  const [isCoinSelectorOpen, setIsCoinSelectorOpen] = useState(false)

  useEffect(() => {
    const updateFavoritesCount = () => {
      try {
        const savedFavorites = localStorage.getItem('cryptoFavorites')
        const parsedFavorites = savedFavorites ? JSON.parse(savedFavorites) : []
        setFavoritesCount(Array.isArray(parsedFavorites) ? parsedFavorites.length : 0)
      } catch {
        setFavoritesCount(0)
      }
    }

    updateFavoritesCount()

    window.addEventListener('storage', updateFavoritesCount)

    return () => {
      window.removeEventListener('storage', updateFavoritesCount)
    }
  }, [isOpen])

  useEffect(() => {
    const fetchCoinsForSelection = async () => {
      if (!isOpen) {
        return
      }

      setIsLoadingCoins(true)

      try {
        const response = await axios.get('/api/crypto', {
          params: {
            start: 1,
            limit: TOTAL_ITEMS,
            convert: currency
          },
          timeout: 60000
        })

        const coins = (response.data.data || []).map((coin) => ({
          id: String(coin.id),
          name: coin.name,
          symbol: coin.symbol
        }))

        setAvailableCoins(coins)
      } catch (error) {
        console.error('Failed to load selectable coins:', error)
      } finally {
        setIsLoadingCoins(false)
      }
    }

    fetchCoinsForSelection()
  }, [currency, isOpen])

  useBodyScrollLock(isOpen)

  if (!isOpen) return null

  const exportOptions = [
    { value: 'all-data', label: `All Data (All ${TOTAL_PAGES} Pages)` },
    { value: 'all-favorites', label: `All Favorites (${favoritesCount})` },
    { value: 'selected-data', label: `Selected Coins (${selectedCoinIds.length})` }
  ]

  const formatPrice = (price) => {
    return `${currency} ${price.toLocaleString('en-US', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })}`
  }

  const formatMarketCap = (marketCap) => {
    return `${currency} ${marketCap.toLocaleString('en-US', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })}`
  }

  const formatDataForExport = (data) => {
    return data.map((crypto) => ({
      Rank: crypto.rank,
      Name: crypto.name,
      Symbol: crypto.symbol,
      Price: formatPrice(crypto.price),
      '24h Change (%)': crypto.change,
      'Market Cap': formatMarketCap(crypto.marketCap)
    }))
  }

  const toggleCoinSelection = (coinId) => {
    setSelectedCoinIds((prev) => {
      if (prev.includes(coinId)) {
        return prev.filter((id) => id !== coinId)
      }

      return [...prev, coinId]
    })
  }

  const selectedCoins = availableCoins.filter((coin) => selectedCoinIds.includes(coin.id))
  const filteredCoins = availableCoins.filter((coin) => {
    const query = coinSearchQuery.trim().toLowerCase()

    if (!query) {
      return true
    }

    return coin.name.toLowerCase().includes(query) || coin.symbol.toLowerCase().includes(query)
  })

  const visibleFilteredCoins = filteredCoins.slice(0, 5)

  const selectedCoinSummary =
    selectedCoins.length === 0
      ? 'Select coin(s)'
      : selectedCoins.length <= 3
        ? selectedCoins.map((coin) => coin.symbol).join(', ')
        : `${selectedCoins.slice(0, 3).map((coin) => coin.symbol).join(', ')} +${selectedCoins.length - 3}`

  const convertToCSV = (data) => {
    if (data.length === 0) return ''
    
    const headers = Object.keys(data[0])
    const csvRows = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header]
          // Escape commas and quotes in values
          const escaped = String(value).replace(/"/g, '""')
          return `"${escaped}"`
        }).join(',')
      )
    ]
    
    return csvRows.join('\n')
  }

  const handleExport = async () => {
    if (exportType === 'selected-data' && !selectedCoinIds.length) {
      alert('Select at least one coin to export.')
      return
    }

    setIsExporting(true)
    
    try {
      let exportData = []

      if (exportType === 'selected-data') {
        const ids = [...selectedCoinIds]
          .map((id) => String(id))
          .sort((a, b) => Number(a) - Number(b))
          .join(',')

        const response = await axios.get('/api/crypto', {
          params: {
            ids,
            convert: currency
          },
          timeout: 60000
        })

        exportData = Object.values(response.data.data).map((coin) => ({
          rank: coin.cmc_rank,
          id: coin.id,
          name: coin.name,
          symbol: coin.symbol,
          price: coin.quote[currency].price,
          change: coin.quote[currency].percent_change_24h,
          marketCap: coin.quote[currency].market_cap
        }))
      } else if (exportType === 'all-favorites') {
        const savedFavorites = localStorage.getItem('cryptoFavorites')
        const parsedFavorites = savedFavorites ? JSON.parse(savedFavorites) : []

        if (!parsedFavorites.length) {
          alert('No favorites to export.')
          setIsExporting(false)
          return
        }

        const ids = parsedFavorites
          .map((item) => item.id)
          .filter(Boolean)
          .sort((a, b) => Number(a) - Number(b))
          .join(',')

        const response = await axios.get('/api/crypto', {
          params: {
            ids,
            convert: currency
          },
          timeout: 60000
        })

        exportData = Object.values(response.data.data).map((coin) => ({
          rank: coin.cmc_rank,
          id: coin.id,
          name: coin.name,
          symbol: coin.symbol,
          price: coin.quote[currency].price,
          change: coin.quote[currency].percent_change_24h,
          marketCap: coin.quote[currency].market_cap
        }))
      } else {
        // Fetch all cryptocurrencies
        const response = await axios.get('/api/crypto', {
          params: {
            start: 1,
            limit: TOTAL_ITEMS,
            convert: currency
          },
          timeout: 60000 // 60 second timeout for large request
        })

        exportData = response.data.data.map((coin) => ({
          rank: coin.cmc_rank,
          id: coin.id,
          name: coin.name,
          symbol: coin.symbol,
          price: coin.quote[currency].price,
          change: coin.quote[currency].percent_change_24h,
          marketCap: coin.quote[currency].market_cap
        }))
      }

      const formattedData = formatDataForExport(exportData)
      
      // Generate date-time filename
      const now = new Date()
      const date = now.toISOString().split('T')[0] // YYYY-MM-DD
      const time = now.toTimeString().slice(0, 8).replace(/:/g, '-') // HH-MM-SS
      const exportSuffix = exportType === 'all-favorites' ? 'favorites' : exportType === 'selected-data' ? 'selected' : 'all-data'
      const filename = `${currency}_${exportSuffix}_${date}_${time}.csv`
      
      const content = convertToCSV(formattedData)
      const mimeType = 'text/csv;charset=utf-8;'

      // Create blob and download
      const blob = new Blob([content], { type: mimeType })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = filename
      link.click()
      
      // Clean up
      URL.revokeObjectURL(link.href)
      onClose()
    } catch (error) {
      console.error('Export failed:', error)
      alert('Failed to export data. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="export-modal-overlay" onClick={onClose}>
      <div className="export-modal" onClick={(e) => e.stopPropagation()}>
        <div className="export-modal-header">
          <h2>Export Cryptocurrency Data</h2>
          <button className="close-btn" onClick={onClose}>&times;</button>
        </div>
        
        <div className="export-modal-content">
          <div className="export-section">
            <label className="export-label">Select Data to Export:</label>
            <select 
              className="export-dropdown"
              value={exportType}
              onChange={(e) => setExportType(e.target.value)}
            >
              {exportOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {exportType === 'selected-data' && (
            <div className="export-section">
              <label className="export-label">Select Coin Data (Single or Multiple):</label>
              <div className="coin-selector">
                <button
                  type="button"
                  className="coin-selector-toggle"
                  onClick={() => setIsCoinSelectorOpen((prev) => !prev)}
                >
                  <span>{selectedCoinSummary}</span>
                  <span>{isCoinSelectorOpen ? '▲' : '▼'}</span>
                </button>

                {isCoinSelectorOpen && (
                  <div className="coin-selector-panel">
                    <input
                      type="text"
                      className="coin-search-input"
                      placeholder="Search coin (e.g., BTC, ETH)"
                      value={coinSearchQuery}
                      onChange={(e) => setCoinSearchQuery(e.target.value)}
                    />

                    <div className="coin-options-list">
                      {isLoadingCoins && <div className="coin-option-empty">Loading coins...</div>}

                      {!isLoadingCoins && filteredCoins.length === 0 && (
                        <div className="coin-option-empty">No matches found.</div>
                      )}

                      {!isLoadingCoins && visibleFilteredCoins.map((coin) => (
                        <label key={coin.id} className="coin-option-item">
                          <input
                            type="checkbox"
                            checked={selectedCoinIds.includes(coin.id)}
                            onChange={() => toggleCoinSelection(coin.id)}
                          />
                          <span>{coin.symbol} - {coin.name}</span>
                        </label>
                      ))}

                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="export-info">
            <div className="info-row">
              <span className="info-label">Current Page:</span>
              <span className="info-value">Page {currentPage} of {TOTAL_PAGES}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Currency:</span>
              <span className="info-value">{currency}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Total Records:</span>
              <span className="info-value">{TOTAL_ITEMS.toLocaleString()} cryptocurrencies</span>
            </div>
            {isExporting && (
              <div className="info-row">
                <span className="info-label" style={{ color: '#4a9eff' }}>Status:</span>
                <span className="info-value" style={{ color: '#4a9eff' }}>
                  {exportType === 'all-favorites'
                    ? 'Fetching favorites...'
                    : exportType === 'selected-data'
                      ? 'Fetching selected coins...'
                      : 'Fetching all data...'}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="export-modal-footer">
          <button className="cancel-btn" onClick={onClose} disabled={isExporting}>Cancel</button>
          <button
            className="export-confirm-btn"
            onClick={handleExport}
            disabled={isExporting || (exportType === 'selected-data' && selectedCoinIds.length === 0)}
          >
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ExportData
