export NAME_API_AUTH="YOUR_BASE64_CREDENTIALS"

curl --request POST \
  --url "https://api.dev.name.com/core/v1/domains" \
  --header "Authorization: Basic ${NAME_API_AUTH}" \
  --header "Content-Type: application/json" \
  --data '{
    "domain": {
      "domainName": "example.se"
    },
    "tldRequirements": {
      "X-NICSE-IDNUMBER": "YOUR_VALID_IDNUMBER"
    },
    "years": 1
  }'
