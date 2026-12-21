**Maison**

***Installation:***
1. Node.js: 
```
winget install Schniz.fnm
fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression
fnm install --use 26
node -v # Should print "v26.15.1".
npm -v # Should print "11.21.3".
```

2. Install dependencies on root folder:
```
npm install
```

**To run the project, run this command in project root folder.**
```
ng serve --open
```


