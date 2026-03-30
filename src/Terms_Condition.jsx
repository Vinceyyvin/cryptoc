import { useState, useEffect } from 'react'
import '../src/styles/Terms.css'
import useBodyScrollLock from './hooks/useBodyScrollLock'

const TermsCondition = ({ isOpen, onClose, showCloseButton = true }) => {
  const [hasScrolled, setHasScrolled] = useState(false)

  useBodyScrollLock(isOpen)

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => setHasScrolled(false), 0)
    }
  }, [isOpen])

  const handleScroll = (e) => {
    const element = e.target
    const isAtBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + 50
    if (isAtBottom) {
      setHasScrolled(true)
    }
  }

  const handleAccept = () => {
    localStorage.setItem('termsAccepted', 'true')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        {showCloseButton && (
          <button className="modal-close" onClick={onClose}>×</button>
        )}
        <h2 className="modal-title">Terms and Conditions</h2>
        <div className="modal-body" onScroll={handleScroll}>
          <div className="terms-content">
            <p className="last-updated">Last Updated: February 27, 2026</p>
            
            <p>
              <strong>Important Notice:</strong> Cryptococcus is a cryptocurrency data viewing platform ONLY. 
              We do not facilitate trading, transactions, or any financial services. This platform provides 
              informational market data for educational purposes only.
            </p>

            <h3>1. Acceptance of Terms</h3>
            <p>
              By accessing and using Cryptococcus, you accept and agree to be bound by the terms and provisions 
              of this agreement. If you do not agree to these terms, please do not use this service. Cryptococcus 
              is a data viewing platform exclusively designed to display cryptocurrency market information sourced 
              from third-party APIs.
            </p>

            <h3>2. Service Description</h3>
            <p>
              Cryptococcus provides real-time and historical cryptocurrency market data including prices, market 
              capitalization, trading volume, and percentage changes. Our service is strictly limited to data 
              viewing and analysis. We explicitly state that:
            </p>
            <ul>
              <li>We do NOT facilitate cryptocurrency buying or selling</li>
              <li>We do NOT process any financial transactions</li>
              <li>We do NOT hold, store, or manage cryptocurrency assets</li>
              <li>We do NOT provide wallet services or custody solutions</li>
              <li>We are NOT a cryptocurrency exchange, broker, or financial institution</li>
            </ul>

            <h3>3. Use License</h3>
            <p>
              Permission is granted to view and use the cryptocurrency data displayed on Cryptococcus for personal, 
              non-commercial purposes only. This license does not include:
            </p>
            <ul>
              <li>Commercial use or redistribution of data</li>
              <li>Automated scraping or data extraction</li>
              <li>Modification or derivative works based on our platform</li>
              <li>Removal of copyright or proprietary notices</li>
            </ul>

            <h3>4. No Financial Advice</h3>
            <p>
              The information provided on Cryptococcus is for informational and educational purposes only and 
              should NOT be considered as:
            </p>
            <ul>
              <li>Financial, investment, or trading advice</li>
              <li>A recommendation to buy, sell, or hold any cryptocurrency</li>
              <li>Professional or expert opinion</li>
              <li>A guarantee of future performance or outcomes</li>
            </ul>
            <p>
              <strong>You are solely responsible for any investment decisions you make.</strong> Always conduct 
              your own research and consult with qualified financial advisors before making investment decisions.
            </p>

            <h3>5. Data Accuracy Disclaimer</h3>
            <p>
              While we strive to provide accurate and up-to-date information, Cryptococcus does NOT warrant that 
              the cryptocurrency data is accurate, complete, reliable, current, or error-free. Market data is 
              sourced from third-party providers (CoinMarketCap API) and may be delayed, contain errors, or be 
              subject to interruptions. We are not responsible for any losses or damages resulting from:
            </p>
            <ul>
              <li>Inaccurate or outdated market data</li>
              <li>API outages or service interruptions</li>
              <li>Display errors or technical glitches</li>
              <li>Network delays or connectivity issues</li>
            </ul>

            <h3>6. No Trading Platform</h3>
            <p>
              To emphasize: Cryptococcus does NOT provide any trading functionality. If you wish to trade 
              cryptocurrencies, you must use a licensed and regulated cryptocurrency exchange. We have no 
              affiliation with any trading platforms and do not receive commissions or referral fees from 
              external exchanges.
            </p>

            <h3>7. Limitation of Liability</h3>
            <p>
              In no event shall Cryptococcus, its operators, or suppliers be liable for any damages including, 
              but not limited to:
            </p>
            <ul>
              <li>Financial losses from investment decisions</li>
              <li>Loss of data or profit</li>
              <li>Business interruption</li>
              <li>Consequential or incidental damages</li>
            </ul>
            <p>
              This applies even if we have been notified of the possibility of such damages. Your use of this 
              platform is at your own risk.
            </p>

            <h3>8. User Responsibilities</h3>
            <p>
              As a user of Cryptococcus, you agree to:
            </p>
            <ul>
              <li>Use the platform for lawful purposes only</li>
              <li>Not attempt to hack, disrupt, or compromise platform security</li>
              <li>Not use automated systems to extract data without permission</li>
              <li>Understand that displayed data is for viewing purposes only</li>
              <li>Conduct your own due diligence before making financial decisions</li>
            </ul>

            <h3>9. Third-Party Links and Services</h3>
            <p>
              Cryptococcus may display data sourced from third-party APIs and services. We are not responsible 
              for the content, accuracy, or practices of these third parties. Their terms of service and privacy 
              policies apply to their respective services.
            </p>

            <h3>10. Modifications to Service</h3>
            <p>
              We reserve the right to modify, suspend, or discontinue any aspect of Cryptococcus at any time 
              without notice. We may also update these Terms and Conditions periodically. Continued use of the 
              platform constitutes acceptance of any modifications.
            </p>

            <h3>11. Governing Law</h3>
            <p>
              These terms and conditions are governed by and construed in accordance with applicable laws. 
              Any disputes arising from your use of Cryptococcus shall be subject to the exclusive jurisdiction 
              of the appropriate courts.
            </p>

            <h3>12. Contact Information</h3>
            <p>
              If you have any questions about these Terms and Conditions, please contact us through our support 
              channels available on the platform.
            </p>

            <p className="disclaimer-note">
              <strong>Final Reminder:</strong> Cryptococcus is a cryptocurrency DATA VIEWING platform only. 
              We do not provide trading services, financial advice, or facilitate any cryptocurrency transactions. 
              Use this platform responsibly and at your own risk.
            </p>
          </div>
        </div>
        <div className="modal-footer">
          <button 
            className={`accept-btn ${hasScrolled ? 'enabled' : 'disabled'}`}
            onClick={handleAccept}
            disabled={!hasScrolled}
          >
            {hasScrolled ? 'Yes, I Understand' : 'Scroll to continue'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default TermsCondition
