export default function Logo({ size = 'sm' }) {
  return (
    <div className={`logo logo--${size}`}>
      <img src="./favicon.svg" alt="" />
      <span>
        Diário de
        <br />
        Leonida
      </span>
    </div>
  )
}
