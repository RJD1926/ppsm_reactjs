import "./Button.scss";

const Button = ({ children, type = "primary", onClick, icon }) => {
  return (
    <button className={`btn btn--${type}`} onClick={onClick}>
      {icon && <span className="btn__icon">{icon}</span>}
      {children}
    </button>
  );
};

export default Button;