import { Link } from "react-router-dom";
import { useIntl } from "react-intl";
import { TbError404 } from "react-icons/tb";

function NotFound() {
  const intl = useIntl();

  return (
    <div
      className="container flex h-screen flex-col items-center justify-center"
      style={{ height: "var(--app-viewport-height)" }}
    >
      <TbError404 className="w-50 h-50" />
      <h1 className="flex items-center gap-2">
        {intl.formatMessage({ id: "notFound.title" })}
      </h1>
      <p>{intl.formatMessage({ id: "notFound.description" })}</p>
      <Link to="/">
        {intl.formatMessage({ id: "notFound.goBackTo" })}{" "}
        <span className="text-blue-500 hover:underline cursor-pointer">
          {intl.formatMessage({ id: "nav.home" })}
        </span>
      </Link>
    </div>
  );
}

export default NotFound;
