import '../src/styles/Terms.css'
import useBodyScrollLock from './hooks/useBodyScrollLock'

const PrivacyPolicy = ({ isOpen, onClose }) => {
  useBodyScrollLock(isOpen)

  if (!isOpen) return null

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <button className="modal-close" onClick={onClose}>×</button>
        <h2 className="modal-title">Privacy Policy</h2>
        <div className="modal-body">
          <div className="terms-content">
            <p className="last-updated">Last Updated: February 27, 2026</p>

            <h3>1. Introduction</h3>
            <p>
              Welcome to Cryptococcus. We are committed to protecting your privacy and ensuring you have a 
              positive experience on our website. This Privacy Policy explains how we collect, use, and 
              safeguard your information when you visit our cryptocurrency data viewing platform.
            </p>
            <p>
              <strong>Important Note:</strong> Cryptococcus is a data viewing platform only. We do not 
              facilitate any cryptocurrency trading, transactions, or financial services. We solely provide 
              informational data about cryptocurrency markets.
            </p>

            <h3>2. Information We Collect</h3>
            <p>
              <strong>Automatically Collected Information:</strong> When you visit Cryptococcus, we may 
              automatically collect certain information about your device, including:
            </p>
            <ul>
              <li>Browser type and version</li>
              <li>Operating system</li>
              <li>IP address</li>
              <li>Pages visited and time spent on pages</li>
              <li>Referring website addresses</li>
              <li>Local storage preferences (e.g., Terms & Conditions acceptance)</li>
            </ul>
            <p>
              <strong>User Preferences:</strong> We store minimal data locally in your browser to remember:
            </p>
            <ul>
              <li>Your currency preference (USD, PHP, JPY, EUR)</li>
              <li>Your acceptance of Terms and Conditions</li>
              <li>Favorite cryptocurrency selections</li>
            </ul>

            <h3>3. How We Use Your Information</h3>
            <p>
              We use the collected information solely for the following purposes:
            </p>
            <ul>
              <li>To provide and maintain our cryptocurrency data viewing service</li>
              <li>To remember your preferences and settings</li>
              <li>To analyze usage patterns and improve user experience</li>
              <li>To detect and prevent technical issues</li>
              <li>To ensure the security and integrity of our platform</li>
            </ul>
            <p>
              We do NOT use your information for marketing, advertising, or selling to third parties.
            </p>

            <h3>4. Data Viewing Only - No Trading</h3>
            <p>
              Cryptococcus is exclusively a cryptocurrency data viewing platform. We want to make it 
              absolutely clear that:
            </p>
            <ul>
              <li>We do NOT facilitate cryptocurrency purchases or sales</li>
              <li>We do NOT handle any financial transactions</li>
              <li>We do NOT store payment information or cryptocurrency wallets</li>
              <li>We do NOT provide investment advice or recommendations</li>
              <li>We are NOT a cryptocurrency exchange or broker</li>
            </ul>
            <p>
              All cryptocurrency data displayed is sourced from third-party APIs (CoinMarketCap) for 
              informational purposes only.
            </p>

            <h3>5. Third-Party Services</h3>
            <p>
              We use CoinMarketCap API to retrieve cryptocurrency market data. When you use our service, 
              your requests may be processed through:
            </p>
            <ul>
              <li>CoinMarketCap API - for real-time cryptocurrency data</li>
              <li>Vercel - for hosting and serverless functions</li>
            </ul>
            <p>
              These third-party services have their own privacy policies. We recommend reviewing their 
              policies to understand how they handle data.
            </p>

            <h3>6. Cookies and Local Storage</h3>
            <p>
              We use browser local storage (not cookies) to store minimal user preferences on your device. 
              This data never leaves your browser and is not transmitted to our servers. You can clear this 
              data at any time through your browser settings.
            </p>

            <h3>7. Data Security</h3>
            <p>
              We implement appropriate security measures to protect the information we collect. However, 
              please note that no method of transmission over the internet is 100% secure. Since we don't 
              collect sensitive personal or financial information, the risk is minimal.
            </p>

            <h3>8. Your Rights</h3>
            <p>
              You have the right to:
            </p>
            <ul>
              <li>Access any personal data we might hold about you</li>
              <li>Clear your local storage data at any time</li>
              <li>Stop using our service at any time</li>
              <li>Request deletion of any data associated with your usage</li>
            </ul>

            <h3>9. Children's Privacy</h3>
            <p>
              Cryptococcus is not intended for users under the age of 18. We do not knowingly collect 
              information from children under 18. If you are a parent or guardian and believe your child 
              has provided us with personal information, please contact us.
            </p>

            <h3>10. International Users</h3>
            <p>
              Cryptococcus is accessible globally. If you access our service from outside your country of 
              residence, please be aware that your information may be transferred to, stored, and processed 
              in the country where our servers are located.
            </p>

            <h3>11. Changes to This Privacy Policy</h3>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of any changes by 
              posting the new Privacy Policy on this page and updating the "Last Updated" date. You are 
              advised to review this Privacy Policy periodically for any changes.
            </p>

            <h3>12. Contact Us</h3>
            <p>
              If you have any questions about this Privacy Policy, please contact us through our support 
              channels or by using the feedback options available on our platform.
            </p>

            <p className="disclaimer-note">
              <strong>Disclaimer:</strong> Cryptococcus is a data viewing platform only and does not provide 
              financial advice, investment recommendations, or facilitate any cryptocurrency trading or 
              transactions. All information is provided for educational and informational purposes only.
            </p>
          </div>
        </div>
        <div className="modal-footer">
          <button className="accept-btn enabled" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default PrivacyPolicy
