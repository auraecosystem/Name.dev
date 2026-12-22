HttpResponse<String> response = Unirest.get("https://api.dev.name.com/core/v1/domaininfo/requirements/{tld}")
  .header("Authorization", "Basic <encoded-value>")
  .asString();
