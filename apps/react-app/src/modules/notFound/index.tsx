import { Link } from "react-router-dom";
import { useIntl } from "react-intl";
import { TbError404 } from "react-icons/tb";

function NotFound() {
  const intl = useIntl();

  return (
    <div className="container flex flex-col items-center justify-center h-screen">
      <TbError404 className="w-50 h-50" />
      <h1 className="flex items-center gap-2">
        {intl.formatMessage({ id: "notFound.title" })}
      </h1>
      <p>{intl.formatMessage({ id: "notFound.description" })}</p>
      <Link to="/">
        {intl.formatMessage({ id: "notFound.goBackToHome" })}{" "}
        {intl.formatMessage({ id: "nav.home" })}
      </Link>
    </div>
  );
}

export default NotFound;
