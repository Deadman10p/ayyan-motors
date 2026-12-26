import { useRef } from "react";
import { Link } from "react-router-dom";

export default function TermsPage() {
  const article = useRef<HTMLDivElement>(null);
  const titles = ['1. Who we are', '2. Accounts', '3. Vehicles, prices and availability', '4. Marketplace sellers', '5. Auctions', '6. Accessories and parts', '7. Feedback and content you send', '8. Notifications', '9. Your data', '10. Use of the site', '11. Limits of our responsibility', '12. Changes to these terms', '13. Governing law and contact'];
  return (
    <main className="wrap page">
      <div className="terms-layout">
        <nav className="terms-index" aria-label="Terms sections">{titles.map((title,i)=><button key={title} onClick={()=>article.current?.querySelectorAll("h2")[i]?.scrollIntoView()}>{title}</button>)}</nav>
        <div className="prose" ref={article}>
        <span className="legal-meta">Last updated: 18 December 2026</span>
        <h1 className="page-title">Terms and Conditions</h1>
        <p className="page-intro">
          These terms cover the use of the Ayyan Motors website, customer accounts, vehicle listings,
          seller and auction applications, accessories, feedback and notifications. By using this site
          or creating an account, you agree to these terms.
        </p>

        <h2>1. Who we are</h2>
        <p>
          This site is operated by Ayyan Motors Ltd ("Ayyan Motors", "we", "us"), Rubaga Road, Access
          Building, Rm 302, Kampala, Uganda. You can contact us at{" "}<a href="mailto:info@ayanmotors.com">info@ayanmotors.com</a> or on +256 758 659 633.
        </p>

        <h2>2. Accounts</h2>
        <ul>
          <li>You must give correct and current details when you create an account.</li>
          <li>You are responsible for keeping your password private and for activity on your account.</li>
          <li>You must be at least 18 years old, or have permission from a parent or guardian, to use account features.</li>
          <li>Tell us at once if you think someone else has used your account. We may suspend accounts that break these terms or the law.</li>
        </ul>

        <h2>3. Vehicles, prices and availability</h2>
        <ul>
          <li>Vehicle details, photos and prices are shown for information. We try to keep them correct, but mistakes can happen.</li>
          <li>A listing does not promise that a vehicle is still available. Availability can change before you pay or collect.</li>
          <li>Prices are shown in the currency you select. Exchange rates are estimates. The amount you pay is confirmed with us in writing or on WhatsApp before payment.</li>
          <li>Taxes, import duties, delivery and registration costs are not included unless we say so in writing.</li>
        </ul>

        <h2>4. Marketplace sellers</h2>
        <ul>
          <li>Seller applications are reviewed by Ayyan Motors. Sending an application does not guarantee that a listing will be accepted or published.</li>
          <li>You must own the vehicle you list, or have the right to sell it, and give correct details about its condition, history and papers.</li>
          <li>We may edit, pause or remove a listing, or ask for more information, before or after it is published.</li>
          <li>You must not list stolen vehicles, vehicles with false papers, or anything that breaks the law.</li>
        </ul>

        <h2>5. Auctions</h2>
        <ul>
          <li>You must apply and be accepted before you can bid in an auction.</li>
          <li>An approved bidder may need to confirm a payment or deposit before bidding. The amount is shown during the application review.</li>
          <li>A bid is an offer to buy. Bids may not be withdrawn unless we agree in writing or the law requires it.</li>
          <li>If you win, we will contact you on the phone number or WhatsApp number on your account with payment and collection steps. If you do not complete the purchase, your deposit may be kept and your account may be suspended.</li>
          <li>We may cancel, delay or re-list an auction if there is an error, a technical fault, or a legal or safety concern.</li>
        </ul>

        <h2>6. Accessories and parts</h2>
        <ul>
          <li>Parts are subject to stock. Adding an item to your basket does not reserve it.</li>
          <li>Fitment information is a guide. Tell us your vehicle model and year before you order, so we can check compatibility.</li>
          <li>Wait for our confirmation of price, availability and delivery before you send payment.</li>
        </ul>

        <h2>7. Feedback and content you send</h2>
        <ul>
          <li>You may send feedback, reviews, photos and messages. You confirm that your content is true and does not break any law or the rights of others.</li>
          <li>You give us permission to use your feedback to answer you, improve our service and, where it is shown as a review, publish it with your first name.</li>
          <li>We may remove content that is abusive, false, misleading or unlawful.</li>
          <li>Our replies are for your account and should not be shared as a promise to another person.</li>
        </ul>

        <h2>8. Notifications</h2>
        <p>
          In-app notices appear in your dashboard. Email and SMS notices are shown as queued in our
          admin centre until a delivery provider confirms them. A queued message is not proof that
          it was delivered. You can ask us to stop sending marketing messages at any time.
        </p>

        <h2>9. Your data</h2>
        <ul>
          <li>We store the details you give us, such as your name, email, phone, applications, feedback and notification reads, to run this service.</li>
          <li>Saved vehicles are kept in your browser on this device. Other account data is kept on our server.</li>
          <li>Passwords are stored as one-way hashes. We do not keep your password in plain text.</li>
          <li>We do not sell your personal data. We may share it with service providers who help us run the site or complete a sale, or when the law requires it.</li>
          <li>You can ask us to correct or delete your account data by contacting us at the email above.</li>
        </ul>

        <h2>10. Use of the site</h2>
        <ul>
          <li>Do not attempt to break into accounts, admin areas or the server, upload harmful code, scrape the site in a way that slows it down, or misuse forms.</li>
          <li>We may limit access to protect the site, our customers or our staff.</li>
          <li>We work to keep the site online and correct, but we do not promise that it will always be free from errors or interruption.</li>
        </ul>

        <h2>11. Limits of our responsibility</h2>
        <p>
          To the extent the law allows, Ayyan Motors is not responsible for indirect losses, loss of
          profit or loss of data that come from using this site. Nothing in these terms removes
          rights you have under the laws of Uganda that cannot be excluded.
        </p>

        <h2>12. Changes to these terms</h2>
        <p>
          We may update these terms. The date at the top shows the latest version. If a change is
          important, we will try to tell account holders by email or in the dashboard. Using the
          site after a change means you accept the new terms.
        </p>

        <h2>13. Governing law and contact</h2>
        <p>
          These terms are governed by the laws of Uganda. If you have a question or complaint, contact
          us first at <a href="mailto:info@ayanmotors.com">info@ayanmotors.com</a> so we can try to
          solve it.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 28 }}>
          <Link to="/feedback" className="btn btn-accent">Send feedback</Link>
          <Link to="/signup" className="btn btn-ghost">Create an account</Link>
          <Link to="/" className="btn btn-ghost">Back to home</Link>
        </div>
      </div>
      </div>
    </main>
  );
}
