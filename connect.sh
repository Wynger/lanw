#!/usr/bin/env bash
# Run once from Google Cloud Shell as the owner of the LANW project.
set -euo pipefail
project=lan-wynger
number=328475294835
pool=lanw-gh-1513815638
account=lanw-hosting
email="$account@$project.iam.gserviceaccount.com"
g() { gcloud "$@" --project="$project" --quiet; }
actual=$(g projects describe "$project" --format='value(projectNumber)')
[[ "$actual" == "$number" ]] || { echo "Проверь номер проекта. Получен $actual"; exit 1; }
echo "Настраиваю публикацию Wynger/lanw (main) в Firebase Hosting проекта $project"
g services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com firebasehosting.googleapis.com
if ! g iam service-accounts describe "$email" >/dev/null 2>&1; then
  g iam service-accounts create "$account" --display-name='LANW Hosting publisher'
fi
if ! g iam workload-identity-pools describe "$pool" --location=global >/dev/null 2>&1; then
  g iam workload-identity-pools create "$pool" --location=global --display-name='LANW GitHub Actions'
fi
condition="assertion.repository_owner_id=='178312761' && assertion.repository_id=='1513815638' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='Wynger/lanw/.github/workflows/hosting.yml@refs/heads/main' && assertion.event_name in ['push','workflow_dispatch']"
provider=(--location=global --workload-identity-pool="$pool")
if ! g iam workload-identity-pools providers describe github "${provider[@]}" >/dev/null 2>&1; then
  g iam workload-identity-pools providers create-oidc github "${provider[@]}" \
    --issuer-uri='https://token.actions.githubusercontent.com' \
    --attribute-mapping='google.subject=assertion.repository_id' --attribute-condition="$condition"
fi
details=$(g iam workload-identity-pools providers describe github "${provider[@]}" --format=json)
python3 - "$condition" "$details" <<'PY'
import json,sys
d=json.loads(sys.argv[2])
if (d['attributeCondition']!=sys.argv[1] or d['oidc']['issuerUri']!='https://token.actions.githubusercontent.com'
    or d['attributeMapping'].get('google.subject')!='assertion.repository_id'):
    sys.exit('Параметры существующего провайдера отличаются. Доступ не выдан.')
PY
member="principal://iam.googleapis.com/projects/$number/locations/global/workloadIdentityPools/$pool/subject/1513815638"
g iam service-accounts add-iam-policy-binding "$email" --member="$member" --role=roles/iam.workloadIdentityUser --format=none
for role in roles/firebasehosting.admin roles/serviceusage.apiKeysViewer; do
  g projects add-iam-policy-binding "$project" --member="serviceAccount:$email" --role="$role" --condition=None --format=none
done
echo 'Готово. Через 5 минут запусти Run workflow на ветке main.'
echo 'https://github.com/Wynger/lanw/actions/workflows/hosting.yml'
