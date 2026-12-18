import { Link } from "react-router-dom";
import { Button, Icon } from "../ui";

/** Title, context line, real counts and the way back to My Pantry. */
function UseFirstHeader({ attention, listed, expired, onJumpToExpired }) {
  return (
    <header className="uf-header">
      <span className="uf-header__icon">
        <Icon name="hourglass" size={30} />
      </span>
      <div className="uf-header__text">
        <h1 className="uf-header__title">Use First</h1>
        <p className="uf-header__subtitle">Know what needs your attention before it expires.</p>
        <p className="uf-header__counts" aria-label="Summary">
          {attention > 0 ? (
            <>
              <strong>{attention}</strong> {attention === 1 ? "food needs" : "foods need"} your attention
            </>
          ) : listed > 0 ? (
            <>Nothing needs urgent attention right now</>
          ) : (
            <>No foods to prioritise right now</>
          )}
          {expired > 0 && (
            <>
              <span aria-hidden="true"> · </span>
              <button type="button" className="uf-header__expired" onClick={onJumpToExpired}>
                {expired} expired to review
              </button>
            </>
          )}
        </p>
      </div>
      <Button as={Link} to="/" variant="secondary" icon="arrow-left" className="uf-header__back">
        My Pantry
      </Button>
    </header>
  );
}

export default UseFirstHeader;
