import { Head, Link } from '@inertiajs/react';
import { DollarSign, FileText, Layers3, Package, Users, Wrench } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { currency } from '@/lib/format';

type DashboardStats = {
    materials: number;
    labor: number;
    equipment: number;
    productions: number;
    pendingRequests: number;
    totalMaterialsValue: number;
};

export default function Dashboard({ stats }: { stats: DashboardStats }) {
    return (
        <>
            <Head title="Dashboard" />

            <div className="flex flex-col gap-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
                    <p className="text-sm text-muted-foreground">
                        Overview of your tender resources and activity
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Link href="/materials">
                        <Card className="dark:border-slate-700 dark:bg-slate-800/60 hover:dark:bg-slate-800/80 transition-colors cursor-pointer">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Materials
                                </CardTitle>
                                <Package className="size-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-semibold">{stats.materials}</div>
                                <p className="text-xs text-muted-foreground">
                                    {currency(stats.totalMaterialsValue)} total value
                                </p>
                            </CardContent>
                        </Card>
                    </Link>

                    <Link href="/labor">
                        <Card className="dark:border-slate-700 dark:bg-slate-800/60 hover:dark:bg-slate-800/80 transition-colors cursor-pointer">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Labor
                                </CardTitle>
                                <Users className="size-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-semibold">{stats.labor}</div>
                                <p className="text-xs text-muted-foreground">active rate entries</p>
                            </CardContent>
                        </Card>
                    </Link>

                    <Link href="/equipment">
                        <Card className="dark:border-slate-700 dark:bg-slate-800/60 hover:dark:bg-slate-800/80 transition-colors cursor-pointer">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Equipment
                                </CardTitle>
                                <Wrench className="size-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-semibold">{stats.equipment}</div>
                                <p className="text-xs text-muted-foreground">units tracked</p>
                            </CardContent>
                        </Card>
                    </Link>

                    <Link href="/productions">
                        <Card className="dark:border-slate-700 dark:bg-slate-800/60 hover:dark:bg-slate-800/80 transition-colors cursor-pointer">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Productions
                                </CardTitle>
                                <Layers3 className="size-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-semibold">{stats.productions}</div>
                                <p className="text-xs text-muted-foreground">production lines</p>
                            </CardContent>
                        </Card>
                    </Link>
                </div>

                <Card className="dark:border-slate-700 dark:bg-slate-800/60">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <FileText className="size-5" />
                                Pending Price Requests
                            </CardTitle>
                            <Button asChild variant="outline" size="sm">
                                <Link href="/price-requests">View All</Link>
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {stats.pendingRequests > 0 ? (
                            <div className="flex items-center gap-3">
                                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                                    {stats.pendingRequests} pending
                                </Badge>
                                <span className="text-sm text-muted-foreground">
                                    awaiting review
                                </span>
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">No pending requests</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
