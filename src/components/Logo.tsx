import logo from '../assets/lucky-cup-logo.png';

/** Lucky Cup brand logo (artwork supplied by the owner). */
export default function Logo() {
  return <img className="logo-img" src={logo} alt="Lucky Cup" draggable={false} />;
}
