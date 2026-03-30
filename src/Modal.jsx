import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import './styles/Modal.css'
import useBodyScrollLock from './hooks/useBodyScrollLock'

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip">
        <p className="label">{payload[0].payload.period}</p>
        <p className="value" style={{ color: payload[0].value >= 0 ? '#4CAF50' : '#f44336' }}>
          {payload[0].value >= 0 ? '+' : ''}{payload[0].value.toFixed(2)}%
        </p>
      </div>
    )
  }
  return null
}

const Modal = ({ isOpen, onClose, crypto, currency }) => {
  useBodyScrollLock(isOpen)

  if (!isOpen || !crypto) return null

  const iconSrc =
    crypto.icon ||
    (crypto.id ? `https://s2.coinmarketcap.com/static/img/coins/64x64/${crypto.id}.png` : '')

  // Prepare data for the line chart - percent changes over time
  const percentChangeData = [
    { period: '90d', value: crypto.percent_change_90d || 0 },
    { period: '60d', value: crypto.percent_change_60d || 0 },
    { period: '30d', value: crypto.percent_change_30d || 0 },
    { period: '7d', value: crypto.percent_change_7d || 0 },
    { period: '24h', value: crypto.percent_change_24h || 0 },
    { period: '1h', value: crypto.percent_change_1h || 0 },
    { period: 'Now', value: 0 }
  ]

  const formatPrice = (price) => {
    if (!price) return 'N/A'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price)
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content crypto-modal-content">
        <button className="modal-close-btn" onClick={onClose}>&times;</button>
        
        {/* Header - Basic Info */}
        <div className="modal-header crypto-modal-header">
          <div className="crypto-info-header">
            {iconSrc && <img src={iconSrc} alt={crypto.name} className="modal-crypto-icon" />}
            <div className="crypto-title">
              <h2>{crypto.name} <span className="crypto-symbol">({crypto.symbol})</span></h2>
              <div className="crypto-meta">
                <span className="crypto-rank">Rank #{crypto.rank}</span>
                <span className={`crypto-change ${crypto.change >= 0 ? 'positive' : 'negative'}`}>
                  {crypto.change >= 0 ? '▲' : '▼'} {Math.abs(crypto.change).toFixed(2)}% (24h)
                </span>
              </div>
            </div>
          </div>
          <div className="crypto-price">
            <div className="price-label">Current Price</div>
            <div className="price-value">{formatPrice(crypto.price)}</div>
          </div>
        </div>

        {/* Line Graph - Percent Changes */}
        <div className="modal-section">
          <h3 className="section-title">Price Performance (90 Days)</h3>
          <div className="performance-chart crypto-performance-chart">
            <ResponsiveContainer width="100%" height={350} minWidth={280} minHeight={260}>
              <LineChart data={percentChangeData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#566573" />
                <XAxis 
                  dataKey="period" 
                  stroke="#ffffff" 
                  tick={{ fill: '#ffffff', fontSize: 12 }}
                  tickMargin={8}
                />
                <YAxis 
                  stroke="#ffffff" 
                  tick={{ fill: '#ffffff', fontSize: 12 }}
                  width={48}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#4CAF50" 
                  strokeWidth={3}
                  dot={{ fill: '#4CAF50', r: 5 }}
                  activeDot={{ r: 7 }}
                  name="Price Change %"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Modal
