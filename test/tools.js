import assert from "assert"
import * as tools from "../src/tools.js"
import languagePreference from "../src/language-preference.js"
describe("Tools", () => {
  it("addContext", () => {
    let object = { }
    assert.equal(tools.addContext(object), object)
    assert.equal(object["@context"], "https://gbv.github.io/jskos/context.json")
    let array = tools.addContext([{}])
    assert.equal(array[0]["@context"], "https://gbv.github.io/jskos/context.json")
  })

  it("clean", () => {
    let object = {
      uri: "http://example.com/test",
      _id: "some_database_identifier",
    }
    assert.ok(object._id)
    tools.clean(object)
    assert.ok(!object._id)
  })

  it("copyDeep", () => {
    let object = {
      uri: "http://example.com/test",
      self: null,
      _test: 3,
    }
    let copy
    // Artifically creating a circular structur
    object.self = [object]
    // First, create a shallow copy
    copy = object
    copy.uri = "http://example.com/test2"
    assert.equal(object.uri, copy.uri)
    // Test the actual deep copy
    copy = tools.copyDeep(object, ["self"])
    assert.ok(copy.self && copy.self.length == 1 && copy.self[0] == null)
    assert.equal(object.uri, copy.uri)
    copy.uri = "http://example.com/test3"
    assert.notEqual(object.uri, copy.uri)
    // All properties starting with an underscore should be ignored
    assert.equal(copy._test, undefined)
    // Test skipUnderscore
    let copy2 = tools.copyDeep(object, ["self"], false)
    assert.equal(copy2._test, object._test)
  })

  it("getAllUris", () => {
    let object = {
      uri: "http://example.com/test",
      identifier: [
        "http://alternative.com/test",
      ],
    }
    let uris = tools.getAllUris(object)
    assert.deepEqual(uris, [
      "http://example.com/test",
      "http://alternative.com/test",
    ])
  })

  it("compare", () => {
    let object1 = {
      uri: "http://example.com/test",
    }
    let object2 = {
      uri: "http://alternative.com/test",
      identifier: [
        "https://example.com/test",
      ],
    }
    let object3 = {
      uri: "http://example.com/test2",
    }
    assert.ok(tools.compare(object1, object2))
    assert.ok(!tools.compare(object1, object3))
    assert.ok(!tools.compare(object1, null))
    assert.ok(!tools.compare(null, object3))
    assert.ok(tools.compare(null, null))
  })

  it("isConcept, isScheme", () => {
    let concepts = [
      {
        type: ["http://www.w3.org/2004/02/skos/core#Concept"],
      },
      {
        inScheme: { uri: "test" },
      },
      {
        topConceptOf: [{ uri: "test" }],
      },
    ]
    let scheme = {
      type: ["http://www.w3.org/2004/02/skos/core#ConceptScheme"],
    }
    let other = {
      type: ["something else"],
    }
    for (let concept of concepts) {
      assert.ok(tools.isConcept(concept))
      assert.ok(!tools.isScheme(concept))
    }
    assert.ok(!tools.isConcept(scheme))
    assert.ok(tools.isScheme(scheme))
    assert.ok(!tools.isConcept(other))
    assert.ok(!tools.isScheme(other))
  })

  it("isContainedIn", () => {
    let objects = [
      { uri: "test1" },
      { uri: "test2" },
      { uri: "test3" },
    ]
    let object1 = { uri: "test1" }
    let object2 = { identifier: ["test2"] }
    let object3 = { uri: "test4" }
    assert.ok(tools.isContainedIn(object1, objects))
    assert.ok(tools.isContainedIn(object2, objects))
    assert.ok(!tools.isContainedIn(object3, objects))
  })

  it("sortConcepts, sortSchemes", () => {
    let objects = [
      {
        uri: "1",
        notation: ["1"],
        prefLabel: {
          de: "Erster Test",
        },
      },
      {
        uri: "0",
        notation: ["1"],
        prefLabel: {
          en: "Erster Test",
        },
      },
      {
        uri: "3",
        notation: ["3"],
        prefLabel: {
          de: "Dritter Test",
        },
      },
      {
        uri: "2",
        notation: ["2"],
        prefLabel: {
          de: "Zweiter Test",
        },
      },
      {
        uri: "11",
        notation: ["11"],
        prefLabel: {
          en: "vierter Test",
        },
      },
    ]
    let sortedConcepts = tools.sortConcepts(objects)
    assert.ok(sortedConcepts[0].uri == "0")
    assert.ok(sortedConcepts[1].uri == "1")
    assert.ok(sortedConcepts[2].uri == "11")
    assert.ok(sortedConcepts[3].uri == "2")
    assert.ok(sortedConcepts[4].uri == "3")
    // Numerical sorting
    sortedConcepts = tools.sortConcepts(objects, true)
    assert.ok(sortedConcepts[0].uri == "0")
    assert.ok(sortedConcepts[1].uri == "1")
    assert.ok(sortedConcepts[2].uri == "2")
    assert.ok(sortedConcepts[3].uri == "3")
    assert.ok(sortedConcepts[4].uri == "11")
    let sortedSchemes = tools.sortSchemes(objects)
    assert.ok(sortedSchemes[0].uri == "0")
    assert.ok(sortedSchemes[1].uri == "1")
    assert.ok(sortedSchemes[2].uri == "11")
    assert.ok(sortedSchemes[3].uri == "2")
    assert.ok(sortedSchemes[4].uri == "3")

    // Numerical sorting with different notation parts
    const objects2 = [
      {
        notation: ["3"],
      },
      {
        notation: ["A B"],
      },
      {
        notation: ["A B 5"],
      },
      {
        notation: ["A B 1"],
      },
      {
        notation: ["A C 2"],
      },
      {
        notation: ["A B 11"],
      },
    ]
    sortedConcepts = tools.sortConcepts(objects2, true)
    assert.equal(sortedConcepts[0].notation[0], "3")
    assert.equal(sortedConcepts[1].notation[0], "A B")
    assert.equal(sortedConcepts[2].notation[0], "A B 1")
    assert.equal(sortedConcepts[3].notation[0], "A B 5")
    assert.equal(sortedConcepts[4].notation[0], "A B 11")
    assert.equal(sortedConcepts[5].notation[0], "A C 2")
  })

  it("sorts every number and letter in a mixed notation", () => {
    const concepts = [
      "A.23-09b", "A.23-11a", "A.23-09a", "A.1-11b", "A.23-2c",
      "A10", "A2", "12b", "12a", "0", "Pä 10", "Pä 2",
    ].map(notation => ({ notation: [notation] }))
    const sorted = tools.sortConcepts(concepts, true)
    assert.deepStrictEqual(sorted.map(c => c.notation[0]), [
      "0", "12a", "12b", "A.1-11b", "A.23-2c", "A.23-09a", "A.23-09b",
      "A.23-11a", "A2", "A10", "Pä 2", "Pä 10",
    ])
  })

  it("compares suffixes after equal numbers before falling back to URI", () => {
    const concepts = [
      { notation: ["A02b"], uri: "1" },
      { notation: ["a2a"], uri: "3" },
      { notation: ["A02a"], uri: "2" },
    ]
    assert.deepStrictEqual(tools.sortConcepts(concepts, true).map(c => c.uri), ["2", "3", "1"])
  })

  it("compares long digit sequences without rounding", () => {
    const larger = { notation: ["9007199254740993"] }
    const smaller = { notation: ["9007199254740992"] }
    assert.deepStrictEqual(tools.sortConcepts([larger, smaller], true), [smaller, larger])
  })

  it("keeps lexical sorting by default and uses URIs for missing notations", () => {
    const a2 = { notation: ["a2"], uri: "1" }
    const a10 = { notation: ["A10"], uri: "2" }
    const missing = { uri: "0" }
    assert.deepStrictEqual(tools.sortConcepts([a2, a10]), [a10, a2])
    assert.deepStrictEqual(tools.sortConcepts([a2, missing], true), [missing, a2])
  })

  it("matchObjectTypes", () => {
    let tests = [
      {
        a: { type: ["http://www.w3.org/2004/02/skos/core#Concept"] },
        b: { type: ["http://www.w3.org/2004/02/skos/core#ConceptScheme"] },
        result: false,
      },
      {
        a: { type: ["http://www.w3.org/2004/02/skos/core#Concept"] },
        b: { type: ["http://www.w3.org/2004/02/skos/core#Concept"] },
        result: true,
      },
      {
        a: { type: [] },
        b: { type: ["http://www.w3.org/2004/02/skos/core#Concept"] },
        result: true,
      },
      {
        a: {},
        b: {},
        result: true,
      },
    ]
    for (let test of tests) {
      assert.equal(tools.matchObjectTypes(test.a, test.b), test.result)
    }
  })

  it("mergeUris", () => {
    let tests = [
      {
        a: {},
        b: {},
        result: {},
      },
      {
        a: null,
        b: {},
        result: null,
      },
      {
        a: {},
        b: null,
        result: {},
      },
      {
        a: { uri: "test1" },
        b: { uri: "test2" },
        result: { uri: "test1", identifier: ["test2"] },
      },
      {
        a: { uri: "test1" },
        b: { uri: "test2", identifier: ["test1", "test3"] },
        result: { uri: "test1", identifier: ["test3", "test2"] },
      },
      // Expect identifier property to be removed if empty
      {
        a: { uri: "test1" },
        b: { identifier: ["test1"] },
        result: { uri: "test1" },
      },
    ]
    for (let test of tests) {
      assert.deepStrictEqual(tools.mergeUris(test.a, test.b), test.result)
    }
  })

  it("merge", () => {
    let tests = [
      // Test empty objects
      {
        a: {},
        b: {},
        result: {},
      },
      // Test adding properties from b to a
      {
        a: { uri: "test" },
        b: { prefLabel: { de: "Test" }},
        result: { uri: "test", prefLabel: { de: "Test" }},
      },
      // Test merging simple object properties
      {
        a: { prefLabel: { de: "testDe" }},
        b: { prefLabel: { en: "testEn" }},
        result: { prefLabel: { de: "testDe", en: "testEn" }},
      },
      // Test merging simple array properties
      {
        a: { test: ["a"] },
        b: { test: ["b"] },
        result: { test: ["a", "b"] },
      },
      // Test merging simple array properties with duplicate values
      {
        a: { test: ["a"] },
        b: { test: ["b","a","c"] },
        result: { test: ["a", "b", "c"] },
      },
      // Test merging null values in array
      {
        a: { test: ["a"] },
        b: { test: ["b", null] },
        result: { test: ["a", "b", null] },
      },
      // Test merging null values in array, null should be last element
      {
        a: { test: ["a", null] },
        b: { test: ["b"] },
        result: { test: ["a", "b", null] },
      },
      // Test merging null values in array, null should only appear once and at the end
      {
        a: { test: ["a", null] },
        b: { test: ["b", null] },
        result: { test: ["a", "b", null] },
      },
      // Test deep merging of arrays
      {
        a: { from: { memberSet: [{ uri: "test1" }, { uri: "test2" }] }},
        b: { from: { memberSet: [{ uri: "test1" }, { uri: "test3" }] }},
        result: { from: { memberSet: [{ uri: "test1" }, { uri: "test2" }, { uri: "test3" }] }},
      },
      // Test URI merging 1
      {
        a: { uri: "test1" },
        b: { uri: "test2" },
        options: { mergeUris: true },
        result: { uri: "test1", identifier: ["test2"] },
      },
      // Test URI merging 2 ("test1" should be removed from identifier)
      {
        a: { uri: "test1" },
        b: { uri: "test2", identifier: ["test1", "test3"] },
        options: { mergeUris: true },
        result: { uri: "test1", identifier: ["test3", "test2"] },
      },
      // Test throwing an error on simple property mismatch
      {
        a: { uri: "test1" },
        b: { uri: "test2" },
        options: { detectMismatch: ["uri"] },
        throws: true,
      },
      // Test throwing an error on deep property mismatch
      {
        a: { prefLabel: { de: "test1" }},
        b: { prefLabel: { de: "test2" }},
        options: { detectMismatch: ["prefLabel.de"] },
        throws: true,
      },
      // Test not throwing an error on deep property match
      {
        a: { prefLabel: { de: "test1" }},
        b: { prefLabel: { de: "test1" }},
        options: { detectMismatch: ["prefLabel.de"] },
        result: { prefLabel: { de: "test1" }},
      },
      // Test for skipping paths 1
      {
        a: { uri: "test1", prefLabel: { de: "test1" }},
        b: { uri: "test1" },
        options: { skipPaths: ["prefLabel"] },
        result: { uri: "test1" },
      },
      // Test for skipping paths 1
      {
        a: { uri: "test1", prefLabel: { de: "test1" }},
        b: { uri: "test1", prefLabel: { en: "test1" }},
        options: { skipPaths: ["prefLabel.en"] },
        result: { uri: "test1", prefLabel: { de: "test1" }},
      },
    ]

    for (let test of tests) {
      if (test.throws) {
        assert.throws(() => tools.merge(test.a, test.b, test.options))
      } else {
        let result = tools.merge(test.a, test.b, test.options)
        assert.deepStrictEqual(result, test.result)
      }
    }
  })

  it("normalize", () => {
    let tests = [
      {
        a: "ä",
        b: "ä",
      },
      {
        a: ["ä"],
        b: ["ä"],
      },
      {
        a: { test: [{ blubb: "ä" }] },
        b: { test: [{ blubb: "ä" }] },
      },
    ]

    for (let test of tests) {
      assert.notDeepStrictEqual(test.a, test.b)
      assert.deepStrictEqual(tools.normalize(test.a), tools.normalize(test.b))
    }
  })

  it("isValidUri", () => {
    let tests = [
      {
        uri: "",
        valid: false,
      },
      {
        uri: "test",
        valid: false,
      },
      {
        uri: "test:test",
        valid: true,
      },
      {
        uri: "http://hello world",
        valid: false,
      },
    ]

    for (let test of tests) {
      assert.equal(tools.isValidUri(test.uri), test.valid)
    }
  })

  it("compareFunctions", () => {
    // Check if functions exist
    const functions = ["mappingsByConcepts"]
    for (let func of functions) {
      assert.equal(typeof tools.compareFunctions[func] === "function", true)
    }
    // TODO: Test actual functionality
    let mappings = [
      {
        from: {
          memberSet: [
            {
              notation: ["b"],
            },
          ],
        },
      },
      {
        from: {
          memberSet: [
            {
              notation: ["a"],
            },
          ],
        },
      },
    ]
    mappings.sort((a, b) =>  tools.compareFunctions.mappingsByConcepts(a, b, "from"))
    assert.equal(mappings[0].from.memberSet[0].notation[0], "a")
    assert.equal(mappings[1].from.memberSet[0].notation[0], "b")
  })

  it("notation", () => {
    let tests = [
      {
        item: {
          notation: ["1", "2"],
        },
        type: null,
        expected: "1",
        message: "Did not return the first notation",
      },
      {
        item: {
          notation: ["test"],
        },
        type: "scheme",
        expected: "TEST",
        message: "Notation for scheme should be uppercased",
      },
      {
        item: {
          notation: ["test"],
          type: ["http://www.w3.org/2004/02/skos/core#ConceptScheme"],
        },
        type: "null",
        expected: "TEST",
        message: "Notation for scheme should be uppercased",
      },
    ]

    for (let test of tests) {
      let notation = tools.notation(test.item, test.type)
      assert.equal(notation, test.expected, `${test.message} (actual: ${notation}, expected: ${test.expected})`)
    }
  })

  it("languageMapContent", () => {

  })

  it("prefLabel", () => {
    let tests = [
      {
        item: {
          prefLabel: {
            en: "English label",
            de: "German label",
          },
        },
        options: {},
        expected: "English label",
        message: "Did not return the expected English label",
      },
      {
        item: {
          prefLabel: {
            en: "English label",
            de: "German label",
          },
        },
        options: {
          language: "de",
        },
        expected: "German label",
        message: "Did not return the expected German label",
      },
      {
        preRun: () => {
          languagePreference.store = null
          languagePreference.defaults = ["de"]
        },
        postRun: () => {
          languagePreference.defaults = ["en"]
        },
        item: {
          prefLabel: {
            en: "English label",
            de: "German label",
          },
        },
        options: {},
        expected: "German label",
        message: "Did not return the expected German label",
      },
      {
        item: {
          uri: "test:hello",
        },
        options: {},
        expected: "test:hello",
        message: "Did not fall back to URI as expected",
      },
      {
        item: {
          uri: "test:hello",
        },
        options: {
          fallbackToUri: false,
        },
        expected: "",
        message: "Did not respect fallbackToUri option",
      },
    ]

    for (let test of tests) {
      test.preRun && test.preRun()
      let prefLabel = tools.prefLabel(test.item, test.options)
      assert.equal(prefLabel, test.expected, `${test.message} (actual: ${prefLabel}, expected: ${test.expected})`)
      test.postRun && test.postRun()
    }
  })

  it("definition", () => {
    let tests = [
      {
        item: {},
        options: {},
        expected: [],
        message: "Did not return the expected empty array",
      },
      {
        item: {
          definition: {
            en: ["English definition"],
            de: ["German definition"],
          },
        },
        options: {},
        expected: ["English definition"],
        message: "Did not return the expected English definition",
      },
      {
        item: {
          definition: {
            en: ["English definition"],
            de: ["German definition"],
          },
        },
        options: {
          language: "de",
        },
        expected: ["German definition"],
        message: "Did not return the expected German definition",
      },
      {
        preRun: () => {
          languagePreference.store = null
          languagePreference.defaults = ["de"]
        },
        postRun: () => {
          languagePreference.defaults = ["en"]
        },
        item: {
          definition: {
            en: ["English definition"],
            de: ["German definition"],
          },
        },
        options: {},
        expected: ["German definition"],
        message: "Did not return the expected German definition",
      },
      {
        item: {
          definition: {
            en: "English definition",
          },
        },
        options: {},
        expected: ["English definition"],
        message: "Did not convert defintion to array",
      },
      {
        item: {
          definition: {
            jp: ["日本語の定義"],
          },
        },
        options: {},
        expected: ["日本語の定義"],
        message: "Did not fall back to Japanese definition",
      },
    ]

    for (let test of tests) {
      test.preRun && test.preRun()
      let definition = tools.definition(test.item, test.options)
      assert.deepEqual(definition, test.expected, `${test.message} (actual: ${definition}, expected: ${test.expected})`)
      test.postRun && test.postRun()
    }
  })

  it("mappingRegistryIsStored", () => {
    const tests = [
      {
        registry: {
          stored: true,
        },
        result: true,
      },
      {
        registry: {
          stored: false,
        },
        result: false,
      },
      {
        registry: null,
        result: false,
      },
      {
        registry: {},
        result: false,
      },
      {
        registry: {
          stored: true,
          provider: {
            constructor: {
              stored: false,
            },
          },
        },
        result: true,
      },
      {
        registry: {
          stored: false,
          provider: {
            constructor: {
              stored: true,
            },
          },
        },
        result: false,
      },
    ]
    for (let test of tests) {
      assert.equal(tools.mappingRegistryIsStored(test.registry), test.result)
    }
  })

  it("annotationCreatorUri", () => {
    const tests = [
      {
        annotation: {},
        creatorUri: null,
      },
      {
        annotation: {
          creator: "test:blubb",
        },
        creatorUri: "test:blubb",
      },
      {
        annotation: {
          creator: {
            id: "test:blubb2",
            name: "test",
          },
        },
        creatorUri: "test:blubb2",
      },
    ]
    for (let test of tests) {
      const creatorUri = tools.annotationCreatorUri(test.annotation)
      assert.equal(creatorUri, test.creatorUri, `did not return the expected creator URI (actual: ${creatorUri}, expected: ${test.creatorUri})`)
    }
  })

  it("annotationCreatorName", () => {
    const tests = [
      {
        annotation: {},
        creatorName: "",
      },
      {
        annotation: {
          creator: "test:blubb",
        },
        creatorName: "",
      },
      {
        annotation: {
          creator: {
            id: "test:blubb2",
            name: "test",
          },
        },
        creatorName: "test",
      },
    ]
    for (let test of tests) {
      const creatorName = tools.annotationCreatorName(test.annotation)
      assert.equal(creatorName, test.creatorName, `did not return the expected creator name (actual: ${creatorName}, expected: ${test.creatorName})`)
    }
  })

  it("annotationCreatorMatches", () => {
    const tests = [
      {
        annotation: {},
        uris: ["test:blubb"],
        result: false,
      },
      {
        annotation: {
          creator: "test:blubb",
        },
        uris: ["test:blubb2"],
        result: false,
      },
      {
        annotation: {
          creator: "test:blubb",
        },
        uris: ["test:blubb"],
        result: true,
      },
      {
        annotation: {
          creator: {
            id: "test:blubb",
            name: "test",
          },
        },
        uris: ["test:blubb2"],
        result: false,
      },
      {
        annotation: {
          creator: {
            id: "test:blubb2",
            name: "test",
          },
        },
        uris: ["test:blubb2"],
        result: true,
      },
    ]
    for (let test of tests) {
      const result = tools.annotationCreatorMatches(test.annotation, test.uris)
      assert.equal(result, test.result, `did not return the expected creator URI (actual: ${result}, expected: ${test.result})`)
    }
  })

  it("guessSchemeFromNotation", () => {
    const schemes = [
      {uri:"x:notationPatternMissing"},
      {uri:"x:any",notationPattern:".+"},
      {uri:"x:digits",notationPattern:"0|[1-9]+"},
      {uri:"x:alpha",notationPattern:"[a-z]+"},
      {uri:"x:alphanum",notationPattern:"[a-z0-9]+"},
    ] 
    const tests = [
      [".", []],
      ["a", ["x:alpha","x:alphanum"]],
      ["123", ["x:digits","x:alphanum"]],
      ["a2", ["x:alphanum"]],
    ]
    for (let [notation,uris] of tests) {
      const found = tools.guessSchemeFromNotation(notation, schemes)
      assert.deepEqual(found.map(({uri})=>uri),uris)
    }
  })
})
