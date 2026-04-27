import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePendingInvitationsQuery, useRolesQuery, useUsersQuery } from "@/graphql/__generated__";
import { useAuthStore } from "@/stores/auth";

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString();
}

interface StatCardProps {
  label: string;
  value: string | number;
  loading?: boolean;
}

function StatCard({ label, value, loading }: StatCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-7 w-16" />
        ) : (
          <div className="text-2xl font-semibold">{value}</div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const userRoles = useAuthStore((s) => s.user?.roles ?? []);

  const usersQuery = useUsersQuery({ filter: undefined, page: 1, limit: 1 });
  const invitationsQuery = usePendingInvitationsQuery();
  const rolesQuery = useRolesQuery();

  const totalUsers = usersQuery.data?.users.total ?? 0;
  const pendingInvitations = invitationsQuery.data?.pendingInvitations ?? [];
  const totalRoles = rolesQuery.data?.roles.length ?? 0;
  const recent = [...pendingInvitations]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total users" value={totalUsers} loading={usersQuery.isLoading} />
        <StatCard
          label="Pending invitations"
          value={pendingInvitations.length}
          loading={invitationsQuery.isLoading}
        />
        <StatCard label="My role(s)" value={userRoles.length > 0 ? userRoles.join(", ") : "—"} />
        <StatCard label="Total roles" value={totalRoles} loading={rolesQuery.isLoading} />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Recent invitations</CardTitle>
        </CardHeader>
        <CardContent>
          {invitationsQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No results</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Expires</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">{inv.email}</TableCell>
                    <TableCell>{inv.roleName}</TableCell>
                    <TableCell>{formatDate(inv.expiresAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
