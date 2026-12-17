module playground/compiler

go 1.27

toolchain go1.27.1

require (
	github.com/ballerina-nutcracker/ballerina/ast v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/common v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/context v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/lib v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/model v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/nodebuilder v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/parser v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/projects v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/semantics v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/semtypes v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/st v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/tools v0.7.1-0.20261208081126-fd83cb251144
)

require (
	github.com/ballerina-nutcracker/ballerina/bir v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/birgen v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/compilerplugin v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/compilerpluginregistry v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/decimal v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/desugar v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/platform v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/prettyprint v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/runtime v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/testplan v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/ballerina-nutcracker/ballerina/values v0.7.1-0.20261208081126-fd83cb251144 // indirect
	github.com/cockroachdb/apd/v3 v3.2.3 // indirect
	github.com/santhosh-tekuri/jsonschema/v6 v6.0.2 // indirect
	golang.org/x/text v0.37.0 // indirect
)

replace (
	github.com/ballerina-nutcracker/ballerina => github.com/ballerina-nutcracker/ballerina v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/ast => github.com/ballerina-nutcracker/ballerina/ast v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/bir => github.com/ballerina-nutcracker/ballerina/bir v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/birgen => github.com/ballerina-nutcracker/ballerina/birgen v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/common => github.com/ballerina-nutcracker/ballerina/common v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/context => github.com/ballerina-nutcracker/ballerina/context v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/decimal => github.com/ballerina-nutcracker/ballerina/decimal v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/desugar => github.com/ballerina-nutcracker/ballerina/desugar v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/lib => github.com/ballerina-nutcracker/ballerina/lib v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/model => github.com/ballerina-nutcracker/ballerina/model v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/nodebuilder => github.com/ballerina-nutcracker/ballerina/nodebuilder v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/parser => github.com/ballerina-nutcracker/ballerina/parser v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/platform => github.com/ballerina-nutcracker/ballerina/platform v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/prettyprint => github.com/ballerina-nutcracker/ballerina/prettyprint v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/projects => github.com/ballerina-nutcracker/ballerina/projects v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/runtime => github.com/ballerina-nutcracker/ballerina/runtime v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/semantics => github.com/ballerina-nutcracker/ballerina/semantics v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/semtypes => github.com/ballerina-nutcracker/ballerina/semtypes v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/st => github.com/ballerina-nutcracker/ballerina/st v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/tools => github.com/ballerina-nutcracker/ballerina/tools v0.7.1-0.20261208081126-fd83cb251144
	github.com/ballerina-nutcracker/ballerina/values => github.com/ballerina-nutcracker/ballerina/values v0.7.1-0.20261208081126-fd83cb251144
)
