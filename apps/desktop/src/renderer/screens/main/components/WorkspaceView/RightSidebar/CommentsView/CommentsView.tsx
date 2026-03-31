import { cn } from "@superset/ui/utils";
import { useParams } from "@tanstack/react-router";
import { LuCheckCircle, LuMessageSquare, LuRefreshCw, LuXCircle } from "react-icons/lu";
import { electronTrpc } from "renderer/lib/electron-trpc";

function formatRelativeTime(dateStr: string): string {
	const date = new Date(dateStr);
	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffMins = Math.floor(diffMs / 60_000);
	const diffHours = Math.floor(diffMins / 60);
	const diffDays = Math.floor(diffHours / 24);

	if (diffMins < 1) return "just now";
	if (diffMins < 60) return `${diffMins}m ago`;
	if (diffHours < 24) return `${diffHours}h ago`;
	if (diffDays < 30) return `${diffDays}d ago`;
	return date.toLocaleDateString();
}

function ReviewStateBadge({ state }: { state: string }) {
	if (state === "APPROVED") {
		return (
			<span className="flex items-center gap-1 text-xs text-green-500">
				<LuCheckCircle className="size-3" />
				Approved
			</span>
		);
	}
	if (state === "CHANGES_REQUESTED") {
		return (
			<span className="flex items-center gap-1 text-xs text-red-500">
				<LuXCircle className="size-3" />
				Changes requested
			</span>
		);
	}
	return null;
}

export function CommentsView({ isActive = true }: { isActive?: boolean }) {
	const { workspaceId } = useParams({ strict: false });

	const { data, isLoading, refetch, isRefetching } =
		electronTrpc.workspaces.getPRComments.useQuery(
			{ workspaceId: workspaceId ?? "" },
			{
				enabled: !!workspaceId && isActive,
				refetchInterval: isActive ? 30_000 : false,
			},
		);

	const comments = data?.comments ?? [];
	const reviews = data?.reviews ?? [];

	const reviewsWithContent = reviews.filter(
		(r) => r.body.trim() || r.state === "APPROVED" || r.state === "CHANGES_REQUESTED",
	);

	const isEmpty = comments.length === 0 && reviewsWithContent.length === 0;

	return (
		<div className="flex flex-col h-full overflow-hidden">
			<div className="flex items-center justify-between px-3 py-2 shrink-0 border-b">
				<span className="text-xs text-muted-foreground">
					{isLoading
						? "Loading…"
						: data === null
							? "No pull request"
							: `${comments.length + reviewsWithContent.length} comment${comments.length + reviewsWithContent.length === 1 ? "" : "s"}`}
				</span>
				<button
					type="button"
					onClick={() => refetch()}
					disabled={isRefetching}
					className="text-muted-foreground/70 hover:text-muted-foreground transition-colors"
					aria-label="Refresh comments"
				>
					<LuRefreshCw
						className={cn("size-3", isRefetching && "animate-spin")}
					/>
				</button>
			</div>

			<div className="flex-1 overflow-y-auto">
				{isLoading && (
					<div className="flex items-center justify-center h-full text-sm text-muted-foreground">
						Loading comments…
					</div>
				)}

				{!isLoading && data === null && (
					<div className="flex flex-col items-center justify-center h-full gap-2 px-4 text-center">
						<LuMessageSquare className="size-8 text-muted-foreground/40" />
						<p className="text-sm text-muted-foreground">No pull request found for this branch</p>
					</div>
				)}

				{!isLoading && data !== null && isEmpty && (
					<div className="flex flex-col items-center justify-center h-full gap-2 px-4 text-center">
						<LuMessageSquare className="size-8 text-muted-foreground/40" />
						<p className="text-sm text-muted-foreground">No comments yet</p>
					</div>
				)}

				{!isLoading && !isEmpty && (
					<div className="flex flex-col divide-y divide-border/50">
						{reviewsWithContent.map((review, i) => {
							const timestamp = review.submittedAt ?? review.createdAt;
							return (
								<div
									// biome-ignore lint/suspicious/noArrayIndexKey: stable order
									key={review.id ?? `review-${i}`}
									className="px-3 py-2.5 flex flex-col gap-1"
								>
									<div className="flex items-center justify-between gap-2">
										<span className="text-xs font-medium text-foreground truncate">
											{review.author.login}
										</span>
										<div className="flex items-center gap-2 shrink-0">
											<ReviewStateBadge state={review.state} />
											{timestamp && (
												<span className="text-xs text-muted-foreground">
													{formatRelativeTime(timestamp)}
												</span>
											)}
										</div>
									</div>
									{review.body.trim() && (
										<p className="text-xs text-muted-foreground whitespace-pre-wrap break-words">
											{review.body}
										</p>
									)}
								</div>
							);
						})}

						{comments.map((comment, i) => (
							<div
								// biome-ignore lint/suspicious/noArrayIndexKey: stable order
								key={comment.id ?? `comment-${i}`}
								className="px-3 py-2.5 flex flex-col gap-1"
							>
								<div className="flex items-center justify-between gap-2">
									<span className="text-xs font-medium text-foreground truncate">
										{comment.author.login}
									</span>
									<span className="text-xs text-muted-foreground shrink-0">
										{formatRelativeTime(comment.createdAt)}
									</span>
								</div>
								<p className="text-xs text-muted-foreground whitespace-pre-wrap break-words">
									{comment.body}
								</p>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
