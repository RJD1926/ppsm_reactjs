import "./Card.scss";

const Card = ({ children, title }) => {
  return (
    <div className="card">
      {title && <h3 className="card__title">{title}</h3>}
      {children}
    </div>
  );
};

export default Card;