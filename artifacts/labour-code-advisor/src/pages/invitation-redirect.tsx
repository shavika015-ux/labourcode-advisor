import { useUser } from "@clerk/react";
import { Redirect } from "wouter";

export default function InvitationRedirect() {
  const { isLoaded, isSignedIn, user } = useUser();
  if (!isLoaded) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center bg-mist text-sm text-soft" role="status">
        Opening your invited workspace…
      </div>
    );
  }
  if (!isSignedIn || !user) return <Redirect to="/sign-in" />;

  const role = user.publicMetadata.role;
  if (role === "client_user" || role === "client") return <Redirect to="/portal/client" />;
  if (role === "executive") return <Redirect to="/portal/staff" />;
  if (role === "content_editor") return <Redirect to="/portal/admin/cms/pages" />;
  if (role === "manager" || role === "owner" || role === "admin" || role === "super_admin") {
    return <Redirect to="/portal/admin" />;
  }
  return <Redirect to="/" />;
}
