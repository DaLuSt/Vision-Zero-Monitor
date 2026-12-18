#!/usr/bin/env bash
# Get a commit made by a workflow into main through a pull request, as the
# protect-main ruleset requires (a PR plus the three CI checks; GITHUB_TOKEN cannot
# be a bypass actor).
#
# Pushes HEAD to a new branch, opens a pull request, waits for the CI run that the
# pull request triggers (ci.yml, pull_request event) and merges once it has passed.
# Only that run counts towards the ruleset's required checks. GitHub holds the CI run
# on a pull request opened by github-actions[bot] (GITHUB_TOKEN) until someone approves
# it, so the workflows pass the data bot GitHub App's token when one is set up. If a run
# is held anyway, the script stops and says so, and the pull request is left open for
# approval and merging by hand. If CI fails, the pull request is also left open and the script exits 1.
#
# Called by update-data.yml and release.yml. Inputs come from environment variables
# only (never interpolated into the script):
#
#   BRANCH     name of the branch to create, e.g. data/refresh-123456789
#   PR_TITLE   pull request title
#   PR_BODY    pull request body
#   GH_TOKEN   token for the gh CLI: the data bot GitHub App's, else GITHUB_TOKEN
#              (needs contents and pull-requests: write, actions: read). The branch is
#              pushed with the credentials actions/checkout stored, the same token.
#
# Writes merge_sha=<sha of the merge commit on main> to $GITHUB_OUTPUT.
set -euo pipefail

sha=$(git rev-parse HEAD)
git push origin "HEAD:refs/heads/$BRANCH"
pr_url=$(gh pr create --base main --head "$BRANCH" --title "$PR_TITLE" --body "$PR_BODY")
echo "Opened $pr_url"

# The pull_request run can take a moment to appear.
run_id=""
for _ in $(seq 1 30); do
  run_id=$(gh run list --workflow ci.yml --event pull_request --commit "$sha" \
    --json databaseId --jq '.[0].databaseId // empty')
  [ -n "$run_id" ] && break
  sleep 10
done
if [ -z "$run_id" ]; then
  echo "::error::No CI run started for $pr_url; it is left open"
  exit 1
fi

# A run held for approval reports status "completed" and conclusion "action_required".
state=$(gh run view "$run_id" --json status,conclusion --jq '"\(.status)/\(.conclusion)"')
if [ "$state" = "completed/action_required" ] || [ "${state%%/*}" = "waiting" ]; then
  echo "::error::CI on $pr_url is waiting for approval: approve the run on the pull request, then merge it once CI passes"
  exit 1
fi

echo "Waiting for CI run $run_id"
if ! gh run watch "$run_id" --exit-status --interval 30; then
  echo "::error::CI failed on $BRANCH; the pull request is left open: $pr_url"
  exit 1
fi

# --match-head-commit: merge only the commit CI has just tested. GitHub can take a
# moment to count the finished checks, so a refused merge is retried a few times. The
# branch is deleted by the repository setting "Automatically delete head branches".
for attempt in 1 2 3 4 5; do
  if gh pr merge "$pr_url" --merge --match-head-commit "$sha"; then
    break
  fi
  if [ "$attempt" = 5 ]; then
    echo "::error::Could not merge $pr_url; it is left open"
    exit 1
  fi
  sleep 20
done
merge_sha=$(gh pr view "$pr_url" --json mergeCommit --jq '.mergeCommit.oid')
echo "Merged $pr_url as $merge_sha"
echo "merge_sha=$merge_sha" >> "$GITHUB_OUTPUT"
