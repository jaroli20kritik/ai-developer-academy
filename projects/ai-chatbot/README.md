# AI chatbot (ASP.NET Core 10, OpenAI Responses API)
No NuGet packages needed.

    dotnet user-secrets set "OpenAI:ApiKey" "<your key>"
    dotnet user-secrets set "OpenAI:Model" "<a model id from the OpenAI models page>"
    dotnet run

Then open the address printed in the console.

Test without a key or cost: `bash ../ai-chatbot-tests/smoke.sh`

Docker: `docker build -t ai-chatbot .` then
`docker run -p 8080:8080 -e OpenAI__ApiKey -e OpenAI__Model ai-chatbot`
