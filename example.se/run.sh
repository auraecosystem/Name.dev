curl --request POST \
  --url https://api.dev.name.com/core/v1/domains \
  --header 'Authorization: Basic <encoded-value>' \
  --header 'Content-Type: application/json' \
  --data '
{
  "domain": {
    "domainName": "example.se"
  },
  "tldRequirements": {
    "X-NICSE-IDNUMBER": "5566778899"
  },
  "years": 1
}
'
