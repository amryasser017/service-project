import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-17 - People search with no match
// Technique: EP invalid (no match) | Data: /people q=zzqxw
// Expected: Empty state 'Nobody found'
try {
	SB.open('/people')
	SB.type(SB.SEARCH, 'zzqxw')
	SB.expectText(SB.EMPTY, 'Nobody found')
} finally {
	SB.close()
}
